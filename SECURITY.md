# Security Policy

## Supported versions
Only the latest published release receives security fixes.

## Reporting a vulnerability
Please do not open a public issue. Use GitHub's private vulnerability reporting for this repository ("Security" tab, "Report a vulnerability"), or contact the maintainers privately through the contact details on the maintainer's GitHub profile. Include the affected version, a reproduction and the impact. You should receive an acknowledgement within a few days.

## Scope notes
- The CLI writes only inside the chosen project or home skills folders and `.android-uipro-backup/`; it never executes downloaded code and makes no network requests.
- Releases are published through GitHub Actions with npm trusted publishing (OIDC) and provenance; no long-lived npm token is stored.
- Skill content is text and JSON. The bundled `scripts/*.mjs` are read-only analysis tools that agents may run locally; review them like any script before allowing an agent to run them.
