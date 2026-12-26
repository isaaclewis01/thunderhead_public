# Security Policy

This repository is public. **Do not post** passwords, API keys, tokens, private logs, health records, personal memories, or identifying data in issues, pull requests, or commits.

## Reporting vulnerabilities

Until a private security contact is established, avoid publishing exploit details. Open a general issue asking maintainers for a private reporting channel, without including sensitive technical details.

## Current scope

The architecture branch contains a limited Python prototype. The offline demo does not perform AI inference; the optional Ollama adapter accepts explicit loopback addresses only and has no cloud fallback. Notes are opt-in and stored in an unencrypted local SQLite database. Model outputs are untrusted, and prompt instructions are not an enforcement-grade security mechanism. No autonomous tool access is implemented. The prototype has not undergone a formal security review.
