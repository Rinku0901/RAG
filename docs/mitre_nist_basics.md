# Incident Response & MITRE ATT&CK Fundamentals

## NIST Incident Response Lifecycle (SP 800-61)
1. **Preparation:** Establishing incident response policies, setting up logging, and training teams before an attack occurs.
2. **Detection and Analysis:** Identifying abnormal behavior using SIEM alerts, firewall logs, or endpoint detection tools, and determining the scope of the breach.
3. **Containment, Eradication, and Recovery:** Isolating infected hosts from the network (containment), deleting malware and patching entry points (eradication), and restoring clean backups (recovery).
4. **Post-Incident Activity:** Conducting a lessons-learned review to update firewall rules and prevent repeat attacks.

## Common MITRE ATT&CK Techniques
- **T1566 - Phishing:** Adversaries send deceptive emails with malicious attachments or credential-harvesting links to gain Initial Access.
- **T1059 - Command and Scripting Interpreter:** Attackers abuse PowerShell, Bash, or Python scripts to execute malicious commands on a compromised system.
- **T1078 - Valid Accounts:** Attackers use stolen or default credentials to bypass defenses and blend in as legitimate users.