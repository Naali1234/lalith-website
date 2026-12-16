# LALITH website: setup

The website runs on Cloudflare Workers. Products and text are stored in D1, uploads in R2.

## 1. Put the files on GitHub
1. Unzip the download.
2. On GitHub, create a new **private** repository named `lalith-website`.
3. Choose **uploading an existing file**, drag in everything *inside* the `lalith-website` folder (keep the folders), and commit.

## 2. Create the database (Cloudflare dashboard)
1. Go to **Storage & databases → D1** and create a database named `lalith-db`.
2. Open its **Console**, paste the whole of `schema.sql`, and run it.
3. Copy the **Database ID**.
4. On GitHub, edit `wrangler.jsonc`, replace `PASTE-YOUR-DATABASE-ID-HERE` with that ID, and commit.

## 3. Create the file storage
Go to **R2** and create a bucket named `lalith-media`. Cloudflare may ask for a payment card to enable R2.

## 4. Publish
1. Go to **Workers & Pages → Create → Import a repository** and choose `lalith-website`.
2. Keep the project name `lalith-website`. Leave the build command empty and the deploy command as `npx wrangler deploy`.
3. Deploy.

## 5. Set the admin password
In the new project, go to **Settings → Variables and Secrets → Add**.
Type: **Secret**. Name: `ADMIN_PASSWORD`. Value: a password of at least 10 characters. Save and deploy.

## 6. Check it
Open the `…workers.dev` address shown by Cloudflare. Add `/admin` to the address to sign in.

## 7. Your own domain (optional)
In the project, go to **Settings → Domains & Routes → Add → Custom domain**.
The domain must be in your Cloudflare account.

## Bringing over changes made in the old admin panel
If you edited products in the old file, open it in that same browser, sign in, and click **Export website data**.
Then on the new site go to `/admin` and click **Import old backup**. This replaces the new site's products and text.

## Good to know
- Uploads are limited to 10 MB per image and 50 MB per video.
- Replaced or deleted photos stay in R2 until you remove them there.
- Menu names in the Cloudflare dashboard can change slightly over time.
