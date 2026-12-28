# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.11.x | Yes |
| 0.10.x | No |

Motet is a client-side React component library. It does not run a server, store data, or handle credentials: `ApiKeyInput` is a masked input whose value belongs to the host application, and no network requests are made by the library. The built-in Markdown renderer keeps that boundary: it does not parse raw HTML, it cleans URLs, and it drops images, so a reply cannot make the browser fetch a URL it names. A renderer you pass through `renderText` can, and that one is yours.

## Reporting a vulnerability

Please report security issues privately rather than in a public issue:

- Use [GitHub's private vulnerability reporting](https://github.com/rodson/motet-ui/security/advisories/new) if it is enabled for this repository.
- Otherwise contact the maintainer through the email on the [GitHub profile](https://github.com/rodson), and include a short description, the affected version, and steps to reproduce.

You'll get an acknowledgement, and we'll agree on a fix and a disclosure timeline before anything is published. Please give us a chance to fix the issue before making it public.

## What is in scope

Issues in the shipped package and docs site: unsafe handling of untrusted content in the built-in Markdown renderer or in `renderText`, `renderStepDetail` or `highlight` slots, DOM injection through component props, dependency vulnerabilities, and anything in the published `dist/` output that differs from the source.

## Out of scope

Issues in the host application (key storage, API routes, authentication, CSP), or in the syntax highlighter and other libraries you pass through Motet's slots. The default Markdown renderer is library code and stays in scope; a renderer you pass through `renderText` belongs to its own maintainers.
