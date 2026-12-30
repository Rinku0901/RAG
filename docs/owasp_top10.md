# OWASP Top 10 Web Application Security Risks

## A01:2021 - Broken Access Control
Access control enforces policy so users cannot act outside of their intended permissions. Failures lead to unauthorized information disclosure, modification, or destruction of data.
- **Example:** Changing a URL parameter from `account?id=101` to `account?id=102` to view another user's profile (IDOR - Insecure Direct Object Reference).
- **Mitigation:** Deny access by default, enforce server-side ownership checks on every request, and disable web server directory listing.

## A02:2021 - Cryptographic Failures
Previously known as Sensitive Data Exposure, this focuses on failures related to cryptography which often lead to exposure of sensitive data like passwords, credit cards, and health records.
- **Example:** Transmitting passwords over unencrypted HTTP or storing passwords using weak hashing algorithms like MD5 or SHA-1.
- **Mitigation:** Enforce HTTPS (TLS 1.3), encrypt sensitive data at rest using AES-256, and hash passwords with Argon2id or bcrypt.

## A03:2021 - Injection (SQL Injection & XSS)
An application is vulnerable to attack when user-supplied data is not validated, filtered, or sanitized by the application.
- **SQL Injection (SQLi):** Attackers insert malicious SQL queries into input fields (e.g., `' OR '1'='1`) to dump or modify database tables.
- **Cross-Site Scripting (XSS):** Attackers inject malicious JavaScript into web pages viewed by other users to steal session cookies.
- **Mitigation:** Use parameterized queries (prepared statements) for databases and context-aware output encoding for HTML rendering.