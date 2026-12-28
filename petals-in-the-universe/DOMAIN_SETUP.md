# Connect sarha.world later

The project is configured for relative routes on the Lovable preview, published project URL, and a future custom domain. The main Sakura story is at `/`, and MAHINOOR is at `/mahinoor/`. No domain or DNS settings have been changed.

## Connect the domain in Lovable

1. Open this project in the Lovable editor.
2. Open **More → Domains**. If this is the first domain, choose **Connect** under **Connect a domain you own**. If the project already has a domain, choose **Connect domain** under **More domains**. You can also choose **Add domain** from the Publish dialog.
3. Enter `sarha.world`, then choose **Continue** and select the root-domain option. Leave the suggested `www.sarha.world` redirect enabled if you want visitors using `www` to reach the main domain too.
4. Choose automatic DNS setup if Lovable offers your domain provider and you want to sign in there. Otherwise choose manual setup. Keep the Lovable setup window open while you follow its instructions; closing it before finishing can cancel the setup.

Custom domains require a paid Lovable plan and project-editor access.

## Add the DNS records Lovable shows

Use the values in the domain setup window for this project. **Do not copy an IP address or verification value from an example or another project:** Lovable supplies the values, including a unique verification token.

For manual setup, sign in to the company where `sarha.world`'s DNS is managed, open its DNS-records page, and add the records Lovable lists:

- Add the shown **A** record for the root domain. The host/name may be `@`, blank, or another form depending on the DNS provider.
- Add the shown **TXT** ownership-verification record. Lovable's root-domain host is typically `_lovable`; copy the full `lovable_verify=...` value exactly as shown.
- Add an **AAAA** record only if Lovable lists one, using its displayed IPv6 value.
- If you keep the `www` redirect, add the separate `www` records Lovable displays, including any verification record.
- Use Lovable's displayed TTL values. If the DNS provider will not accept them, use that provider's default.

Remove conflicting A, AAAA, or CNAME records for the same host only when they point somewhere other than the values Lovable gave you. Keep unrelated records, especially MX and email-related TXT records, so email continues to work.

Return to Lovable, click **Done**, and use **Check again** if the status asks you to verify the records. DNS updates may take up to 72 hours to spread everywhere. The DNS host format and the exact records can vary, so follow the live setup window if it differs from this guide.

## Check both pages and HTTPS

After Lovable shows the domain as **Active**, publish the project if it is not already published. Open these addresses in a browser:

- `https://sarha.world/` — the main Sakura story
- `https://sarha.world/mahinoor/` — the independent MAHINOOR music page

Refresh each address directly, not just by navigating from the home page. Both should still open. Lovable provisions the HTTPS certificate and redirects HTTP to HTTPS automatically; no certificate file or code change is needed. If you have restrictive CAA records, Lovable's current instructions list the certificate authorities that must be allowed.

## If a page shows a 404

1. Check that the project has finished publishing the latest version.
2. Check the address carefully: use `/` for the story and `/mahinoor/` for the music page.
3. In the Lovable editor, open **More → Domains** and check its status and **Setup instructions**. Correct any DNS value that differs, then choose **Check again**.
4. If DNS is still propagating, wait and try again later. Remove conflicting A/AAAA/CNAME records for that same host, but do not remove email records.
5. For a proxied DNS provider such as Cloudflare, follow Lovable's **Advanced → Uses Cloudflare or similar proxy** setup instead of mixing proxy records with the standard A-record setup.

TanStack Start routes on Lovable support direct visits and page refreshes automatically. No `_redirects`, `netlify.toml`, `vercel.json`, or other host-specific rewrite file is needed; adding one is not the fix for a missing route. If a route still fails after publishing, confirm the route file and its declared path in the project before changing hosting settings.

## Official Lovable instructions

- [Set up a custom domain](https://docs.lovable.dev/features/custom-domain)
- [Connect a domain from another provider](https://docs.lovable.dev/features/custom-domain-connect)
- [Launch your site on a custom domain](https://docs.lovable.dev/tips-tricks/launch-on-a-custom-domain)
- [Routing on published apps and previews](https://docs.lovable.dev/features/projects/editor)