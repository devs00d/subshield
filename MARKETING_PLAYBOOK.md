# SubShield marketing playbook ($0 ad spend)

**Goal for the first 30 days:** 10 companies with their real subcontractor list in SubShield. Not upvotes, not traffic.

**The offer, everywhere:** "Send me your messy sub spreadsheet. I'll clean it up and send it back ready to import, free. Then you get 14 days to try it, no card."

## Before your first post

- [ ] **Pick your link.** This file uses `https://subshield-psi.vercel.app`. If you get your own domain, find and replace it here first. Don't type `subshield.vercel.app`: that is a different company.
- [ ] **Sign up as a stranger would.** Use an email address you have never used with the app. Check that the sign-in email arrives, import a list, send yourself an upload request, and upload from your phone.
- [ ] **Read each group's rules** on the day you post. If software posts are not allowed, send the moderators the message below and wait for a yes.
- [ ] **Fill in every [bracket]** with something true. Don't invent a story, a customer or a result. Contractors will ask.
- [ ] **Record the demo** (script below) with made-up companies only.

**Message to moderators**

> Hi, I built a small tool that tracks subcontractor insurance certificates. I'd like to post an offer to clean up people's sub spreadsheets for free, and say clearly that I'm the developer. Is that OK here, or is there a thread you'd prefer I use?

## How the free spreadsheet setup works

1. They send their spreadsheet. Ask for **company names, contact names, emails, phone numbers and trades only**. No tax IDs, no bank details.
2. You fix it up and save it as a CSV with exactly these column headers:

   ```
   company_name,contact_email,contact_name,trade,contact_phone
   ```

   `company_name` and `contact_email` are required. The limit is 500 rows per file.
3. You send the CSV back. They sign up, click **Import CSV** on the dashboard, and check the preview. You never need their login.
4. Ask which limits they require, and tell them where to enter them (**Settings**).
5. Delete your copy of their file, and tell them you did.

It should be a small job for a normal list. Offer it to 10 companies at a time so you can keep the promise.

---

## 1. Reddit posts

**Ground rules**

- Comment helpfully for a week or two before you post. Accounts that only promote get removed.
- Post in one subreddit at a time, a few days apart. Don't paste the same text in all three.
- Leave the link out of the post. Share it when someone asks, or if the rules allow links.
- Reply to every comment, including the rude ones, for the first two hours.

### r/Construction

**Title:** GCs: how are you keeping track of sub insurance? I'll clean up your spreadsheet for free

> I'm a solo developer, and I've been building a tool for tracking subs' insurance certificates. So yes, I have a horse in this race.
>
> My understanding is that the usual setup is a spreadsheet, a folder of PDFs, and one person in the office who's supposed to notice when somebody's GL runs out halfway through a job.
>
> I want to see how people really do this, so here's a trade. Send me your sub list, however ugly it is. I'll fix the duplicates, sort out the missing emails and columns, and send back a clean file. Free, and it's yours to keep in Excel if you never want to look at my tool.
>
> Just names, emails and trades. No tax IDs or anything sensitive, and I delete my copy afterwards. I can do about 10 of these.
>
> Even if you don't want that, I'd like to know: what happens on your jobs when a sub's cert expires? Do you keep them off site, hold the check, or find out later?

### r/Contractors

**Title:** If you hire subs, what do you check on their COI besides the date?

> Asking because I'm building software for this as a solo developer, and I'd rather hear it from people who run jobs than guess.
>
> The things I know to check so far:
>
> - the limits meet what the contract asks for
> - workers' comp is current, not just general liability
> - you're listed as additional insured, not only as certificate holder
> - the name matches the company you signed with
>
> What am I missing? What has burned you?
>
> And if your list of subs and expiration dates is a mess, I'll clean it up for free and send it back. I do it by hand, I don't need anything sensitive, and there's no catch beyond me learning how people keep these. Comment or message me.

### r/PropertyManagement

**Title:** How do you chase vendors for updated insurance certificates?

> For those of you with a lot of vendors (plumbers, landscapers, roofers, cleaners): who keeps track of their COIs, and how?
>
> Full disclosure, I'm a solo developer building a tool for this. The vendor gets a link, uploads the certificate from their phone without an account, and gets reminded before it expires. I'm trying to find out if it fits property management as well as it fits contractors.
>
> If your vendor list lives in a spreadsheet, I'll tidy it up for you for free: duplicates, missing contacts, one clean row per vendor. You keep the file either way. I only need names, emails and what they do.
>
> Mostly I'd like to hear what's annoying about how you do it today. Is it getting the certificate at all, or the renewals a year later?

**When someone asks for the link, reply:**

> Sure: https://subshield-psi.vercel.app. It's free for 14 days with no card, then $39.99 a month. Send me your list first if you'd like and I'll get it ready to import. I'm the developer, so tell me what's broken.

---

## 2. Facebook group posts

Look for local contractor groups, "general contractors [your state]", and landlord or property manager groups. Attach the video. Many groups only allow promotion on certain days, so check first.

### Post A: general contractors

> GCs, quick one. If a sub's insurance ran out last week, would you know?
>
> I built a simple tool that tracks it and emails the sub before it expires. 30-second video below.
>
> I'll set up your sub list for you, free, for the first 10 people. Comment "LIST" and I'll message you.

### Post B: the office person

> This one's for whoever in the office gets stuck chasing subs for certificates.
>
> You send a link. They take a photo of the cert and upload it from their phone. No login. You check the numbers and approve it, and the reminders go out on their own.
>
> I'm the developer, and I'm looking for a few people to try it and tell me what's missing. Free for 14 days, no card, and I'll get your spreadsheet ready to import. Message me.

### Post C: property managers and landlords

> Property managers: how many of your vendors have a current insurance certificate on file right now?
>
> If the answer is "I'd have to check", I made something for that. Short video below.
>
> Send me your vendor list and I'll clean it up for free, whether or not you use the tool. Comment or message me.

### 30-second demo video

**Set up:** Record your screen at 1080p with the browser zoomed to 125%. Use a demo account with made-up companies and one sub whose certificate you can review. Close other tabs and turn off notifications. Add captions, because most people watch on mute.

| Time | On screen | Say |
|---|---|---|
| 0–4s | Dashboard, with the red and amber badges visible | "Do you know which of your subs has expired insurance right now?" |
| 4–9s | Click the **Expired / Non-compliant** card so the list filters | "This shows you. Red is a problem, yellow runs out within 30 days." |
| 9–13s | Click **Send request** on one sub | "Click here, and the sub gets a link by email." |
| 13–18s | The upload page on a phone, choosing a photo | "They upload a photo or PDF from their phone. No login." |
| 18–25s | Review screen, with a limit marked red | "It reads the certificate, and flags anything below what you require. You check it and approve." |
| 25–30s | Back to the dashboard | "Then it reminds them before it expires. Send me your sub list and I'll set it up free." |

If you run long, cut the pauses while pages load. Don't speed up your voice. Record the AI step only if `ANTHROPIC_API_KEY` is set on the live site, because without it the fields start out blank.

---

## 3. DM and cold email scripts

**Rules that keep you out of trouble**

- Write to a business address, one company at a time. Don't buy lists.
- In the US, commercial email must have an honest subject line, your postal address, and a way to opt out. The emails below include both lines. A PO box works. Other countries are stricter, so stay in the US until you've checked.
- If someone says no, don't write again. Keep a list so you don't forget.
- Change the first line for every person. If you can't find anything true to say about them, skip them.

### Script 1: DM to a small general contractor

> Hi [name], saw your [project or post, something specific]. Looks good.
>
> I'm a solo developer, and I built a tool that keeps track of subs' insurance certificates and reminds them before they expire. I'm looking for a few small GCs to try it.
>
> If you send me your sub list, I'll get it ready to import for free, and you'd have 14 days to see if it's useful. No card. Worth a look, or is this already handled?

### Script 2: cold email to a small general contractor

**Subject:** Tracking insurance for [company]'s subs

> Hi [name],
>
> I saw [company] is working on [project]. With several subs on a job, somebody usually ends up chasing insurance certificates.
>
> I built SubShield to take that over. Subs upload their certificate through a link, you approve the limits and dates, and they get reminders before anything expires.
>
> I'll set up your sub list for you at no cost. Send me the spreadsheet you have now, and I'll return it ready to import. The trial is 14 days with no credit card, then $39.99 a month if you keep it.
>
> Should I send a 30-second video?
>
> [Your name], developer of SubShield
> https://subshield-psi.vercel.app
> [Your postal address]
> Not interested? Reply "no thanks" and I won't write again.

### Script 3: cold email to a property manager

**Subject:** Vendor insurance certificates at [company]

> Hi [name],
>
> Who at [company] makes sure the plumbers, roofers and landscapers have current insurance?
>
> I built a tool for this. Each vendor gets a link and uploads their certificate, with no account. You see who is current and who isn't, and vendors are reminded 30 days and 7 days before a policy runs out.
>
> I'm offering free setup to a few property managers. Send me your vendor list, and I'll clean it up so you can import it in one go. 14 days free, no card, then $39.99 a month for all your vendors.
>
> If someone else handles this, could you point me to them?
>
> [Your name], developer of SubShield
> https://subshield-psi.vercel.app
> [Your postal address]
> Not interested? Reply "no thanks" and I won't write again.

### One follow-up, 4 days later, then stop

> Hi [name], one quick follow-up. The free list cleanup still stands, even if you keep using Excel afterwards. If it's not a priority, no problem, and I won't keep emailing.

### When they reply

- **"How much?"** "$39.99 a month, unlimited subs. First 14 days are free, and nothing is charged unless you subscribe."
- **"We use a spreadsheet."** "Most people do. Send it over and I'll clean it up either way."
- **"Is our data safe?"** "Each company can only see its own data, and uploads are private. Here's the privacy policy: https://subshield-psi.vercel.app/privacy"
- **"Does it check endorsements?" or "Does it work with Procore?"** "Not today. If you need that, illumend (it used to be myCOI) does both."

---

## 4. Your 15 minutes a day

**Monday to Friday**

- [ ] **0–3 min: replies.** Answer every DM, comment and email. Someone who sent you a spreadsheet comes before everything else.
- [ ] **3–7 min: help two people.** Find two threads and write a useful answer without mentioning SubShield. Search for "certificate of insurance", "COI", "sub insurance" or "additional insured".
- [ ] **7–13 min: contact three new companies.** Use script 1, 2 or 3, each with its own first line. Find them on Google Maps ("general contractor near [city]") or in your state's license lookup.
- [ ] **13–15 min: write it down.** One row per company: name, where you found them, date, reply, next step.

Cleaning up spreadsheets is extra time. Do it the same day if you can.

**One bigger job a day, in place of the two threads**

| Day | Job |
|---|---|
| Monday | Post in one subreddit, if the rules allow it |
| Tuesday | Send follow-ups to last week's companies |
| Wednesday | Post in one Facebook group with the video |
| Thursday | Message trial users: "What almost stopped you from using it?" |
| Friday | Count the week (below) and pick one thing to change |

**Friday numbers**

| | Week 1 | Week 2 | Week 3 | Week 4 |
|---|---|---|---|---|
| Companies contacted (aim for 15) | | | | |
| Replies | | | | |
| Spreadsheets received | | | | |
| Trials started | | | | |
| Paying | | | | |

**What the numbers tell you**

- **Few replies:** change the first line and the subject, or who you write to.
- **Replies but no spreadsheets:** the offer isn't clear, or they don't trust you yet. Send the video first.
- **Spreadsheets but no trials:** sign-up is the problem. Offer to do it together on a 10-minute call.
- **Trials but nobody pays:** ask them why before you build anything.

## Pages to share

- **How-to guide:** https://subshield-psi.vercel.app/guides/subcontractor-coi-tracking. Good in answers, because it's useful without signing up.
- **myCOI comparison:** https://subshield-psi.vercel.app/alternatives/mycoi. Only for people already comparing tools. Recheck the facts about illumend every few months.

To help Google find them, add the site to [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`. Search traffic usually takes months, so the daily outreach comes first.
