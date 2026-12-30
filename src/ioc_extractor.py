import ipaddress
import re
from typing import Dict, List


def extract_iocs(text: str) -> Dict[str, List[str]]:
    """Extracts IPs, URLs, domains, and SHA256/MD5 hashes from raw log text."""
    # Extract IPv4 addresses and classify public vs. private
    raw_ips = set(re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", text))
    public_ips, private_ips = [], []
    for ip in raw_ips:
        try:
            ip_obj = ipaddress.ip_address(ip)
            if ip_obj.is_private:
                private_ips.append(ip)
            else:
                public_ips.append(ip)
        except ValueError:
            continue

    # Extract URLs and file hashes
    urls = sorted(set(re.findall(r"https?://[^\s\"'<>]+", text)))
    sha256 = sorted(set(re.findall(r"\b[a-fA-F0-9]{64}\b", text)))
    md5 = sorted(set(re.findall(r"\b[a-fA-F0-9]{32}\b", text)))

    # Extract CVE IDs and MITRE Technique IDs if present
    cves = sorted(
        set(re.findall(r"\bCVE-\d{4}-\d{4,7}\b", text, re.IGNORECASE))
    )
    mitre_ids = sorted(
        set(re.findall(r"\bT\d{4}(?:\.\d{3})?\b", text, re.IGNORECASE))
    )

    return {
        "public_ips": sorted(public_ips),
        "private_ips": sorted(private_ips),
        "urls": urls,
        "sha256_hashes": sha256,
        "md5_hashes": md5,
        "cves": [c.upper() for c in cves],
        "mitre_ids": [m.upper() for m in mitre_ids],
    }