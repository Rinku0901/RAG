import os
import re
from typing import Dict, List
import chromadb
from chromadb.utils import embedding_functions
from rank_bm25 import BM25Okapi


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-zA-Z0-9_.:-]+", text.lower())


class HybridCyberRetriever:

    def __init__(
        self,
        persist_dir: str = "./chroma_db",
        collection_name: str = "cybersathi_docs",
    ):
        self.client = chromadb.PersistentClient(path=persist_dir)
        self.embed_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            embedding_function=self.embed_fn,
        )

        # Load all stored documents to build the in-memory BM25 keyword index
        stored = self.collection.get(include=["documents", "metadatas"])
        self.ids: List[str] = stored.get("ids", [])
        self.documents: List[str] = stored.get("documents", [])
        self.metadatas: List[Dict] = stored.get("metadatas", [])

        if self.documents:
            tokenized_corpus = [_tokenize(doc) for doc in self.documents]
            self.bm25 = BM25Okapi(tokenized_corpus)
        else:
            self.bm25 = None

    def search(self, query: str, top_k: int = 4) -> List[Dict]:
        """Combines dense ChromaDB search + BM25 keyword search via Reciprocal Rank Fusion."""
        if not self.documents or self.bm25 is None:
            return []

        n_candidates = min(len(self.documents), max(top_k * 2, 6))

        # 1. Dense Vector Search
        vec_res = self.collection.query(
            query_texts=[query],
            n_results=n_candidates,
            include=["documents", "metadatas"],
        )
        vec_ids = vec_res["ids"][0] if vec_res["ids"] else []

        # 2. BM25 Keyword Search
        tokenized_query = _tokenize(query)
        bm25_scores = self.bm25.get_scores(tokenized_query)
        ranked_indices = sorted(
            range(len(bm25_scores)), key=lambda i: bm25_scores[i], reverse=True
        )[:n_candidates]
        bm25_ids = [self.ids[i] for i in ranked_indices if bm25_scores[i] > 0]

        # 3. Reciprocal Rank Fusion (RRF)
        rrf_scores: Dict[str, float] = {}
        k = 60
        for rank, doc_id in enumerate(vec_ids):
            rrf_scores[doc_id] = rrf_scores.get(doc_id, 0.0) + 1.0 / (
                k + rank + 1
            )
        for rank, doc_id in enumerate(bm25_ids):
            rrf_scores[doc_id] = rrf_scores.get(doc_id, 0.0) + 1.0 / (
                k + rank + 1
            )

        top_ids = sorted(
            rrf_scores.keys(), key=lambda x: rrf_scores[x], reverse=True
        )[:top_k]

        id_to_index = {doc_id: idx for idx, doc_id in enumerate(self.ids)}
        results = []
        for doc_id in top_ids:
            idx = id_to_index[doc_id]
            results.append({
                "id": doc_id,
                "text": self.documents[idx],
                "metadata": self.metadatas[idx],
                "score": round(rrf_scores[doc_id], 4),
            })
        return results