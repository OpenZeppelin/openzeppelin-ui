---
'@openzeppelin/ui-utils': patch
---

`sanitizeHtml`: rebuilt on an allowlist instead of regex removal, which could be bypassed. Nested or split payloads such as `<scr<script>ipt>` or a second `on…=` handler hidden inside the first could reassemble into live markup, and `</script >` end tags with spaces or attributes were not recognised.

The output now keeps only the allowed tags (`a`, `b`, `strong`, `i`, `em`, `code`, `br`, `ul`, `ol`, `li`, `p`). An `<a>` keeps only `href`, `title`, `target` and `rel`; every other tag loses all its attributes. `<script>` and `<style>` blocks are dropped with their content, and an unclosed block drops the rest of the input. `href` is kept only for http:, https:, mailto: and scheme-less URLs, after decoding entities and ignoring whitespace. An unsafe `href` is now removed rather than replaced with `#`. `<` and `>` in text are escaped, so HTML comments and doctypes now render as escaped text instead of being stripped.
