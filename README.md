# LALITH website: setup

The website runs on Cloudflare Workers. Products, text and photos are stored in D1.

## 1. Put the files on GitHub
1. On GitHub, create a new **private** repository named `lalith-website`.
2. Choose **uploading an existing file**, drag in everything *inside* the `lalith-website` folder (keep the folders), and commit.

## 2. Create the database (Cloudflare dashboard)
1. Go to **Storage & databases → D1** and create a database named `lalith-db`.
2. Open its **Console**, paste the whole of `schema.sql`, and run it.
3. Copy the **Database ID**.
4. On GitHub, edit `wrangler.jsonc`, replace `PASTE-YOUR-DATABASE-ID-HERE` with that ID, and commit.

## 3. Publish
1. Go to **Workers & Pages → Create → Import a repository** and choose `lalith-website`.
2. Keep the project name `lalith-website`. Leave the build command empty and the deploy command as `npx wrangler deploy`.
3. Deploy.

## 4. Set the admin password
In the new project, go to **Settings → Variables and Secrets → Add**.
Type: **Secret**. Name: `ADMIN_PASSWORD`. Value: a password of at least 10 characters. Save and deploy.

## 5. Check it
Open the `…workers.dev` address shown by Cloudflare. Add `/admin` to the address to sign in.

## 6. Your own domain (optional)
In the project, go to **Settings → Domains & Routes → Add → Custom domain**.
The domain must be in your Cloudflare account.

## Bringing over changes made in the old admin panel
If you edited products in the old file, open it in that same browser, sign in, and click **Export website data**.
Then on the new site go to `/admin` and click **Import old backup**. This replaces the new site's products and text.

## Good to know
- Photos are shrunk automatically when uploaded (about 500 KB at most).
- Replaced or deleted photos stay in the database. The free plan holds 500 MB.
- Menu names in the Cloudflare dashboard can change slightly over time.
