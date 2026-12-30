import time
from src.retriever import HybridCyberRetriever

BENCHMARK = [
    {
        "query": (
            "420 failed SSH login attempts for root from 185.220.101.42"
        ),
        "expected_id": "T1110",
    },
    {
        "query": "powershell.exe -w hidden -enc JABjAGwAaQBlAG4AdAA=",
        "expected_id": "T1059.001",
    },
    {
        "query": (
            "Suspicious email with SPF fail and lookalike login link"
        ),
        "expected_id": "T1566",
    },
    {
        "query": (
            "User changed id=102 to id=103 in URL and viewed another profile"
        ),
        "expected_id": "A01:2021",
    },
    {
        "query": (
            "cursor.execute(f'SELECT * FROM users WHERE name={user_input}')"
        ),
        "expected_id": "A03:2021",
    },
    {
        "query": (
            "Hardcoded AWS secret key committed inside config.py"
        ),
        "expected_id": "A07:2021",
    },
    {
        "query": "How do I prevent brute force attacks on SSH?",
        "expected_id": "T1110",
    },
    {
        "query": "What is MITRE T1059.001 and how do you mitigate it?",
        "expected_id": "T1059.001",
    },
    {
        "query": "How to fix SQL injection in Python?",
        "expected_id": "A03:2021",
    },
    {
        "query": "Difference between DMARC and DKIM against phishing",
        "expected_id": "T1566",
    },
]


def run_evaluation():
    retriever = HybridCyberRetriever(
        persist_dir="./chroma_db", collection_name="cybersathi_docs"
    )
    if not retriever.documents:
        print("No documents indexed. Run `python ingest.py` first.")
        return

    hits = 0
    latencies_ms = []

    print(
        f"Running Hybrid RAG Evaluation on {len(BENCHMARK)} queries...\n"
    )
    for item in BENCHMARK:
        start = time.perf_counter()
        results = retriever.search(item["query"], top_k=3)
        elapsed_ms = (time.perf_counter() - start) * 1000
        latencies_ms.append(elapsed_ms)

        retrieved_ids = [r["id"] for r in results]
        matched = item["expected_id"] in retrieved_ids
        if matched:
            hits += 1

        status = "PASS" if matched else "MISS"
        print(
            f"[{status}] Expected: {item['expected_id']:<10} | Got: {retrieved_ids} | {elapsed_ms:.1f} ms"
        )

    recall = (hits / len(BENCHMARK)) * 100
    avg_latency = sum(latencies_ms) / len(latencies_ms)

    print("\n--- Summary Metrics (Use on Resume) ---")
    print(f"Top-3 Retrieval Recall : {recall:.1f}% ({hits}/{len(BENCHMARK)})")
    print(f"Avg Retrieval Latency  : {avg_latency:.1f} ms")


if __name__ == "__main__":
    run_evaluation()