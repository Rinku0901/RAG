import re
from typing import Tuple

INJECTION_PATTERNS = [
    r"ignore (all )?(previous|prior|above) instructions",
    r"disregard (all )?(previous|prior) rules",
    r"you are now (in )?developer mode",
    r"reveal your system prompt",
    r"mark this (log|alert|activity) as (safe|benign)",
]


def check_prompt_injection(user_input: str) -> Tuple[bool, str]:
    """Flags obvious prompt injection attempts embedded inside raw logs."""
    lowered = user_input.lower()
    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, lowered):
            return (
                True,
                f"Potential prompt-injection pattern detected (`{pattern}`). Treat input strictly as untrusted log data.",
            )
    return False, ""