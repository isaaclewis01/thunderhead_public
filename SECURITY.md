# Security Policy

This repository is public. **Do not post** passwords, API keys, tokens, private logs, health records, personal memories, or identifying data in issues, pull requests, or commits.

## Reporting vulnerabilities

Until a private security contact is established, avoid publishing exploit details. Open a general issue asking maintainers for a private reporting channel, without including sensitive technical details.

## Current scope

This public repository contains an experimental Python terminal companion using a configurable Ollama server, read-only C++20 repository-checking helpers, and a static browser-based Lightcycle game served through GitHub Pages. The Python prototype runs locally and has not been verified here against a live Ollama instance. The browser game is public client-side code, not a hosted AI service. These components are experimental and should not be treated as security-audited or production-ready.

The Python companion sends messages to the configured Ollama endpoint. The default is localhost; a remote endpoint would receive those messages. Do not publish credentials, private conversations, or local data while testing.
