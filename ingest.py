
import chromadb
from chromadb.utils import embedding_functions

CYBER_DOCS = [
    {
        "id": "T1110",
        "title": "Brute Force (MITRE ATT&CK T1110)",
        "framework": "MITRE ATT&CK",
        "text": "MITRE ATT&CK T1110 - Brute Force: Adversaries use brute force techniques to gain access to accounts via high volumes of failed SSH, RDP, or web login attempts. Mitigation: Enforce account lockout, MFA, fail2ban, and rate limiting."
    },
    {
        "id": "T1059.001",
        "title": "PowerShell Execution (MITRE ATT&CK T1059.001)",
        "framework": "MITRE ATT&CK",
        "text": "MITRE ATT&CK T1059.001 - PowerShell: Adversaries abuse PowerShell commands with Base64-encoded payloads (-EncodedCommand or -enc), hidden windows (-w hidden), or Invoke-WebRequest download cradles. Mitigation: Enable Script Block Logging, Constrained Language Mode, and AMSI."
    },
    {
        "id": "T1566",
        "title": "Phishing (MITRE ATT&CK T1566)",
        "framework": "MITRE ATT&CK",
        "text": "MITRE ATT&CK T1566 - Phishing: Adversaries send deceptive messages with malicious attachments or credential-harvesting links, often showing SPF/DKIM failures and lookalike URLs. Mitigation: Enforce DMARC/SPF/DKIM and phishing-resistant MFA."
    },
    {
        "id": "A01:2021",
        "title": "Broken Access Control (OWASP A01:2021)",
        "framework": "OWASP Top 10",
        "text": "OWASP A01:2021 - Broken Access Control: Users act outside intended permissions, such as modifying URL parameters (IDOR) to view another user's records. Fix: Deny access by default and enforce server-side ownership checks."
    },
    {
        "id": "A03:2021",
        "title": "Injection / SQL Injection (OWASP A03:2021)",
        "framework": "OWASP Top 10",
        "text": "OWASP A03:2021 - Injection: User input is concatenated directly into SQL commands (e.g., f'SELECT * FROM users WHERE id = {user_id}'). Fix: Use parameterized queries / prepared statements."
    },
    {
        "id": "A07:2021",
        "title": "Identification and Authentication Failures (OWASP A07:2021)",
        "framework": "OWASP Top 10",
        "text": "OWASP A07:2021 - Authentication Failures: Weak password policies, credential stuffing, or hardcoded API keys in source code. Fix: Store secrets in .env, hash passwords with bcrypt/Argon2, and use MFA."
    }
]

def build_index():
    client = chromadb.PersistentClient(path="./chroma_db")
    embed_fn = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    collection = client.get_or_create_collection(name="cybersathi_docs", embedding_function=embed_fn)
    collection.upsert(
        ids=[d["id"] for d in CYBER_DOCS],
        documents=[d["text"] for d in CYBER_DOCS],
        metadatas=[{"title": d["title"], "framework": d["framework"]} for d in CYBER_DOCS],
    )
    print(f"Indexed {len(CYBER_DOCS)} cybersecurity documents into ./chroma_db")

if __name__ == "__main__":
    build_index()
