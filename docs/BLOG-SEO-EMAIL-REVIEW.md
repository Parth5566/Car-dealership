# Blog SEO and enquiry email review

Reviewed 9 November 2026 against the local implementation.

## Blog discovery and metadata

- `llms.txt` uses canonical public links, current public contact settings, the latest six published articles, the blog directory and the XML sitemap. It is a discovery document, not a guarantee of search indexing.
- The dynamic sitemap includes all currently published articles without the blog-list pagination limit. Drafts, archived posts and future scheduled posts are excluded. Article URLs use stable slugs and accurate modification/publication timestamps rather than the sitemap request time.
- Article sitemap images now include the banner and referenced inline images, deduplicated. Unused uploads and unpublished articles' media are excluded. Public blog media is permitted in `robots.txt`.
- Article metadata includes title/description fallbacks, canonical URL, author, category, Open Graph article dates and sharing image, Twitter/X large-image cards, and configured keywords. Twitter/X image metadata now preserves the banner alternative text.
- BlogPosting structured data includes the headline, author, publisher reference, publication/update dates, word count, reading time and an article-specific cover image when supplied. Breadcrumbs are included. The original publication date survives edits.
- The article title is the public page H1. Rich-text body headings are normalized to avoid a second H1; image-specific alt text, captions and safe links survive rendering.
- Uploads are validated and converted to WebP. Cover and inline alt text are validated independently. A cover is optional; the admin editor recommends adding a relevant one. Without a cover, social cards use the site sharing graphic, while article structured data does not falsely identify a generic logo as an article photograph.

## Email subjects and delivery

All contact, vehicle, test-drive, seller and insurance notifications already generate non-empty staff and customer subjects. The worker now also supplies a fallback for old queue entries with a missing or blank subject and flattens subject line breaks.

Examples:

- Staff: `[NCR Wheelz] New vehicle enquiry · NCR-42`
- Customer: `NCR Wheelz · We’ve received your request · NCR-42`

The sender name is NCR Wheelz. Messages have separate recipient envelopes, plain-text and HTML alternatives, Reply-To, and a stable Message-ID. SMTP uses authenticated TLS. Having a subject does not guarantee inbox placement; authentication results and sender reputation must be checked on a delivered message.

## Validation

- 44 SEO, backend blog and email tests passed, including Nodemailer MIME Subject checks and sitemap-media visibility coverage.
- 8 rich-editor/document tests passed, including heading hierarchy, alt text, safe rendering and reading-time calculation.
- Frontend TypeScript checks passed.
- MySQL integration checks were attempted but could not connect to `127.0.0.1:3306` in this session (`EPERM`). Run the following in the normal project terminal to complete those checks:

```sh
node --test --test-concurrency=1 --test-name-pattern='blog|email outbox' backend/tests/integration.test.js
```

No production data, credentials or email delivery were changed by the tests. No migration or dependency change is required for this review.

References: [Google Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Gmail sender guidelines](https://support.google.com/mail/answer/81126).
