# Insurance enquiries

The public `/insurance` page accepts buying, renewal and current-policy-help enquiries for private cars and commercial yellow-plate cabs. It is linked from the homepage insurance card and the footer. The layout uses scoped CSS with stacked cards and a single-column form on small screens.

The form uses the existing `/api/v1/enquiries` endpoint and records `/insurance` as its source. Request type, vehicle use, car details, optional insurer/expiry date and the message are saved in the lead message. Staff review these in **Admin → Leads**. Existing consent, rate limits, API validation and transactional email queue handling apply. Insurance messages have an **Insurance enquiry** subject and customer request label; when notification delivery is enabled, both configured staff inboxes and the customer receive the usual separate messages. No additional migration or dependency is required.

The page collects neither premiums nor policy documents and does not issue a policy. It makes no claim of insurer affiliation, licensing, a confirmed premium or active cover. Any future quote/issuance integration needs the actual provider's supported workflow and business details.

## Current-policy checks

No insurance lookup API is configured. The page links to the official VAHAN citizen service, clearly labelled as an external check. It does not simulate a lookup, request an OTP, or display an invented insurance result. Users are directed to their insurer's policy document/customer portal for complete and current terms.

The official destination is linked by the Government of Himachal Pradesh's [Know Your Vehicle Detail page](https://hpkangra.nic.in/service/know-your-vehicle-detail/). The Odisha Motor Vehicle Department also describes insurance validity among [mParivahan's vehicle details](https://odishatransport.gov.in/content/mParivahan/7).

## Contact and SEO

The floating call destination is derived from the configured WhatsApp number. The default is **+91 99581 25967**. Explicitly clearing WhatsApp in customized public settings also removes the matching floating-call destination; the site's other listed telephone contacts remain available.

The insurance page has its own title, description, canonical, Open Graph/Twitter metadata, WebPage and breadcrumb structured data, and one H1. The shared public-page registry includes it automatically in `sitemap.xml` and the directory in `llms.txt`; the latter also explains the insurance-enquiry service and its limits. Existing robots rules already allow this public route.

## Validation

Focused regression tests verify insurance request serialization and consent, reference display after success, preservation after failure, staff/customer email labels, and synchronized floating contact numbers. The SEO suite renders the actual insurance page along with all other public discovery pages and checks headings, image alternatives and schema/metadata.

No real customer email is sent by these source tests. Live delivery and browser visual checks require a running environment.
