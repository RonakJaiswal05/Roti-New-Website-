# Number audit: Roti Foundation Mumbai website demo

Checked 1 December 2026, and again on 2 December 2026 against Roti Bank Samachar
Issue 93 (November 2026), which the client supplied. Every number on the live pages
was listed and traced to a source. Anything that could not be traced to a published
source was removed.

**2 December 2026, go-live check.** The headline total, the city split and the meals
chart now come from Issue 93 (31,623,867 meals). Issue 93 also prints the Issue 92
total (31,192,568), so the October figure that was waiting for verification is now
confirmed. The CSR-1 number, the 80G URN, the office address and the social handles
are taken from Issue 93. Every page was re-read for service promises that nobody has
committed to; those are listed in section 4.

**3 December 2026, launch check.** The client sent Samachar Issues 89 to 92 (July to
October 2026) and four registration certificates. The meals chart now has every month
from June to November 2026. The 80G URN on the site now follows the 80G approval
certificate (Form 10AD, 29 March 2026): **AADTR4438G25MB02**. Issue 93 still prints the
older URN (AADTR4438GF20217); the client should use the new one in future issues. The
12A URN, trust registration number and CSR-1 approval date also come from the
certificates. "~15,000" meals a day now reads "Nearly 15,000", the Samachar's own words.

**Rule from now on:** a number may appear on the site only if it is in
`src/data/facts.json` with its source, or is simple arithmetic on those figures
(for example ₹1 crore ÷ ₹40). The build fails if a page asks for a figure that
is not in the fact sheet.

---

## 1. Roti Foundation Mumbai's own figures (all from the Roti Bank Samachar)

| Figure on the site | Value | Source (checked in the PDF) |
|---|---|---|
| Meals served since 2017 (headline, end of the meals chart) | **31,623,867** ("31.6 million") | [Issue 93, Nov 2026](/assets/samachar/roti-bank-samachar-issue-93-november-2026.pdf): "Total: 31,623,867", and the city split adds up to it exactly |
| Meals added since the October issue | **431,299** | Issue 93: "431,299 more meals added to the count" (31,623,867 − 31,192,568) |
| Ration and milk powder, November 2026 | **4,353.1 kg from 11 donors** (plus 180 biscuit packets) | Issue 93, donor table |
| Vivazo meals for Mr. Sushil Jiwarajka's 70th birthday | **10,000 meals**, 26 November 2026 | Issue 93, "Celebrating 70 years of giving" |
| CSR-1 registration | **CSR00006332** | Approval letter for Form CSR-1, 20 May 2021; also Issue 93 |
| 80G registration | **URN AADTR4438G25MB02**, assessment years 2027-28 to 2031-32 | 80G approval certificate (Form 10AD, CIT Exemptions Mumbai, 29 March 2026). Issue 93 prints the older URN AADTR4438GF20217. |
| 12AB registration | **URN AADTR4438G25MB01** | Form 10AD, 29 March 2026 |
| Public trust registration | **E-34021 (M)** | Certificate of registration, Charity Commissioner, Greater Mumbai |
| School children fed every day | **18,000+** | Issue 88: "18000+ school children" |
| Schools in Mumbai | **53** | Issue 88: "53 schools" |
| Patients fed every day | **1,000+** | Issue 88: "1000+ patients everyday" |
| Meals served in Mumbai in June 2026 | **2,18,330** | Issue 88 (fact sheet only) |
| Meals cooked daily in the Mumbai kitchen | **Nearly 15,000** | Issue 85, March 2026: "cooking nearly 15,000 meals every single day" |
| Cost of a nutritious meal for a child | **₹40** | Issue 82, Dec 2025: "40/- Cost of a nutritious meal for a child"; also Issues 45, 69, 74 |
| Cities | **7** | Issue 93 city split; also Issue 87 (May 2026) and Issue 82 |
| States | **5** | Geography of the 7 cities (Maharashtra, Tamil Nadu, Telangana, Odisha, Gujarat) |
| Meals by city | Mumbai 20,819,093 · Nagpur 6,821,850 · Coimbatore 2,084,874 · Chennai 864,544 · Hyderabad 521,400 · Cuttack 358,106 · Ahmedabad 154,000 · **total 31,623,867** | Issue 93, November 2026, meals by city (the seven cities add up exactly to the total) |
| Konkan Railway donation | **8,940 kg** of rations worth ₹5 lakh | Issue 82, Dec 2025 |
| Aurum Ventures | food delivery van; 20,000 stationery kits across 55 schools | Issue 45, Aug 2022 (van); Issue 88, June 2026 (kits) |
| Hospital meals | outside KEM Hospital | Issue 84, Feb 2026 |
| Kashipur, Odisha | school nutrition at Agragamee School | Issues 85 and 86 |

### The meals record (Impact page chart and timelines)

| Date | Meals | Source |
|---|---|---|
| Dec 2019 | 1 million | Samachar Dec 2019: "surpassed our 2019 target of 1 million meals" |
| Aug 2022 | 9,749,932 | Issue 45 |
| Sep 2022 | 10,005,998 | Issue 46 cover |
| May 2023 | 11,751,567 | May 2023 cover |
| Aug 2023 | 12,417,129 | Issue 58 cover |
| May 2024 | 14,000,000+ | Issue 63 |
| Nov 2024 | 18,000,000+ | Issue 69 |
| Apr 2025 | 20,954,639 | Issue 74 |
| Dec 2025 | 25,026,494 | Issue 82 |
| Mar 2026 | 27,168,137 | Issue 85 |
| Apr 2026 | 27,818,604 | Issue 86 |
| May 2026 | 28,018,869 | Issue 87 |
| Jun 2026 | 28,334,399 | Issue 88 |
| Jul 2026 | 28,882,925 | Issue 89 cover. (Issue 89's city chart adds up to 28,837,025, so only the cover total is used.) |
| Aug 2026 | 29,824,510 | Issue 90 |
| Sep 2026 | 30,455,813 | Issue 91 |
| Oct 2026 | 31,192,568 | Issue 92 (and as printed in Issue 93) |
| Nov 2026 | 31,623,867 | Issue 93 |

### Arithmetic shown on the site (labelled as such)

| Figure | How it is worked out |
|---|---|
| About 340 children in an average partner school | 18,000+ children ÷ 53 schools (Issue 88) |
| ₹13,600 feeds an average school for a day | 340 × ₹40 |
| ₹1 lakh = 2,500 meals; ₹1 crore = 2,50,000 meals | amount ÷ ₹40 |
| Give page: 25 / 250 / 2,500 children | ₹1,000 / ₹10,000 / ₹1,00,000 ÷ ₹40 |
| CSR builder: meals and "days of meals for an average school" | amount ÷ ₹40, then ÷ 340 |
| Meals-by-city percentages | each city ÷ the May 2026 total |

---

## 2. Hunger and food-waste statistics

| Figure | Value | Source |
|---|---|---|
| India's Global Hunger Index rank | **100th of 122** | [GHI 2026, India page](https://www.globalhungerindex.org/india.html), released 14 Oct 2026 |
| India's GHI score | **24.1, "serious"** | same |
| GHI trend (2026 report series) | 2000: 38.1 · 2006: 37.0 · 2012: 28.8 · 2018: 25.8 · 2026: 24.1 | same page. Note: the GHI says scores from different reports must not be compared, so only the 2026 report's own series is used. |
| Child stunting (under five) | **29.3%** | NFHS-6 (2023–24), cited on the GHI India page |
| Child wasting | **19.0%** | NFHS-6 (2023–24), GHI India page |
| Underweight | **31.8%** | NFHS-6, Union Health Ministry release (May 2026), reported by [Down To Earth](https://www.downtoearth.org.in/health/dont-waste-the-future-nfhs-6-shows-why-better-execution-could-matter-more-than-bigger-budgets), [Factly](https://factly.in/nfhs-6-shows-indias-children-are-surviving-more-but-eating-poorly/) and others |
| Severe wasting | **5.2%** | same |
| Undernourishment | **9.8%, 142.5 million people** (2023–25) | FAO et al., SOFI 2026; 9.8% confirmed on the GHI India page |
| Indian household food waste | **78.1 million tonnes a year, 55 kg a person** (2022 data) | [UNEP Food Waste Index Report 2024](https://www.unep.org/resources/publication/food-waste-index-report-2024) |
| Global food waste | **1.05 billion tonnes, 19% of food available to consumers** (2022) | same |
| Mumbai solid waste | **6,300 tonnes a day, 72.6% wet (food) waste** (2021–22) | BMC Environment Status Report 2021–22, via [Praja Foundation](https://www.praja.org/praja_docs/praja_downloads/Report%20of%20Status%20of%20Civic%20Issues%20in%20Mumbai%202023.pdf) and the Free Press Journal |
| Post-harvest losses | **₹1.53 lakh crore a year** (2020–22) | NABCONS study for MoFPI (2022), via [ICRIER Policy Brief 20](https://icrier.org/pdf/Policy_Brief_20.pdf) |
| GHI 2017 (Founder page) | India 100th of 119 | Global Hunger Index 2017 |

---

## 3. Founder page facts

| Fact | Source |
|---|---|
| Joined the IPS in 1976; retired as DGP Maharashtra, March 2011 (35 years) | rotibankfoundation.org About page; profiles on indianmasterminds.com and the Rotary Club of Bombay |
| Commissioner of Police for Mumbai, Thane and Nagpur; 6 years in the Crime Branch; 11 years in the IB and CBI; DIG in the Naxal-affected Nagpur region | rotibankfoundation.org About page |
| Police medals 1993, 1998, 2000 | rotibankfoundation.org About page |
| City-wide plan for 5,000 CCTV cameras | DQ Week report quoting Commissioner Sivanandan |
| *The Brahmastra Unleashed* (2025) | Indus Source; launch coverage in Nagpur Today and DT Next |
| Launched 23 December 2017 at Lower Parel station, one GPS-tracked van, with the dabbawalas and a London-based NRI | [IANS via Business Standard, 23 Dec 2017](https://www.business-standard.com/article/news-ians/ex-top-cop-uk-nri-dabbawalas-set-up-mumbai-roti-bank-117122300578_1.html) |
| Own kitchen since January 2020 | rotibankfoundation.org home page |
| Lockdown: about 35,000 people a day in Mumbai and 2,500 in Nagpur, from 26 March 2020 | [PTI via Business Standard, 23 Apr 2020](https://business-standard.com/article/pti-stories/former-top-cop-s-ngo-serves-food-to-35-000-people-in-mumbai-120042300704_1.html) |
| 12,000 meals a day (April 2023) | [Free Press Journal, 24 Apr 2023](https://www.freepressjournal.in/mumbai/mumbai-former-top-cop-d-sivanandans-roti-bank-continues-to-feed-citys-slum-school-kids) |
| 23rd Samaj Shakti Awards, May 2024 | Samachar Issue 63: "honored at Shree Hariharputra Bhajan Samaj's 23rd Samaj Shakti Awards 2024" |
| Soldierathon 3.0, August 2022 | Samachar Issue 45 |

### Trustees (About page, Home strip and the /trustees profiles)

The core facts below are from the "Our Trustees" section of [rotibankfoundation.org/about-us](https://rotibankfoundation.org/about-us/), checked 2 Dec 2026. The fuller profiles on /trustees add the facts in the next table, each from the source named.

| Trustee | Facts used |
|---|---|
| Shri D. Sivanandhan, Founder & Managing Trustee | DGP Maharashtra (retired March 2011); Commissioner of Police for Mumbai, Thane and Nagpur; 6 years in the Mumbai Crime Branch; 11 years with the IB and CBI; DIG, Naxal-affected Nagpur region; professor at the University of Madras; co-author of *Chanakya's Seven Secrets of Leadership*; President's Police Medal for Distinguished Service (2000), Police Medal for Meritorious Service (1993), Internal Security Medal (1998). "Managing Trustee" from Samachar Issues 45 and 63. |
| Mr. Sushil Jiwarajka, Trustee | Chairman, Artheon Group (telecom, renewable energy, industrial batteries, e-commerce); Honorary Consul General of Greece in Mumbai; CMD, Essjay Ericsson Pvt. Ltd. (JV with LM Ericsson, Sweden); founder, OMC Power; mentor to entrepreneurs; member of Central and State Government committees. |
| Prof. Dr. S. Natarajan, Trustee | Padma Shri, 2013, presented by President Shri Pranab Mukherjee; established Aditya Jyot eye care; third-generation ophthalmologist and vitreo-retinal surgeon; President of all Ocular Trauma Societies; research on blindness prevention. |

**Trustee photographs (3 Dec 2026).** The earlier photos were too blurred. Mr. Sushil
Jiwarajka's portrait is from his profile on infracorpafrica.com; Prof. Dr. S. Natarajan's is
from his profile on the Dr. Agarwal's Eye Hospital website (cropped above the hospital
logo). Both were matched against the birthday photograph in Samachar Issue 93. Ask the
trustees' offices for their preferred official portraits and replace these when they arrive.

**Photos from the Samachar (3 Dec 2026).** The Home hero and the "Moments from recent
months" mosaic use photographs from Issues 89 to 93. Each caption repeats only what the
issue itself says (B. K. Birla Public School 891 kg, Issue 93 p. 7; GJNRF cargo van,
Issue 92 p. 10; Aurum volunteers on 17, 21 and 23 September, Issue 91 p. 4; Alkem at KEM
Hospital over five days, Issue 90 pp. 4 and 5; Agragamee School, Kashipur, Issue 89 p. 9).

#### Added on the /trustees profiles (checked 2 Dec 2026)

| Fact on the page | Source and wording |
|---|---|
| Jiwarajka: Chairman, FICCI (WRC), 2000 – 2014 | [empowHER India, advisory board](https://empowherindia.org/about.html): "chairman, FICCI … WRC (2000-March 2014)". The page does not spell out WRC, so neither do we. |
| Jiwarajka: Chairman, Indo-Arab Chamber of Commerce and Industry, 2005 – 2013 | empowHER India: "(2005-March 2013)" |
| Jiwarajka: President, Infrastructure & Logistics Federation of India; National Vice-President, Air Passengers Association of India; past President, All India Organisation of Employers; Managing Trustee, Dwarkadas Jiwarajka Memorial Trust; independent director on several boards | empowHER India, same paragraph |
| Jiwarajka: has funded 60 toilets a year through empowHER India; advisory board member | empowHER India: "has been funding the construction of 60 toilets every year". Written in the past tense on our page because the same bio refers to a 2020 goal, so it may be dated. |
| Jiwarajka: past President, ICC India | rotibankfoundation.org; [ICC India Executive Committee](https://www.iccindiaonline.org/files/ec.pdf) |
| Jiwarajka: founded OMC Power; passion for Indian film music | rotibankfoundation.org |
| Natarajan: Aditya Jyot founded 1990 at Dadar, expanded to Wadala | [Aditya Jyot Eye Hospital](https://www.adityajyoteyehospital.org/meet-our-doctor.html) |
| Natarajan: M.B.B.S., Madras Medical College, 1980; D.O., University of Madras, 1984; F.R.V.S., Sankara Nethralaya, 1985 | Aditya Jyot (MBBS 1980); [Wikipedia](https://en.wikipedia.org/wiki/Sundaram_Natarajan) (D.O. 1984, F.R.V.S. 1985) |
| Natarajan: vitreo-retinal surgeon since 1984, from Sankara Nethralaya | [ESASO faculty profile](https://www.esaso.org/faculty/natarajan-s/): "Vitreo-retinal surgeon since 1984 from Sankara Nethralaya days" |
| Natarajan: President of the International Society of Ocular Trauma, the Asia-Pacific Ophthalmic Trauma Society and the Ocular Trauma Society of India; President, Sankara Nethralaya Alumni | ESASO faculty profile; Wikipedia |
| Natarajan: Board of Trustees, International Council of Ophthalmology | Wikipedia ("ICO Board of Trustees") |
| Natarajan: President, All India Ophthalmological Society, 2019 – 2020 | [AIOS circular signed by him as President, 2019](https://www.aios.org/article-194-aios-5point.php); a Feb 2020 AIOS conference report names him President; the 2021 AIOC programme book lists him as Immediate Past President. (ESASO's older profile says Vice President.) |
| Natarajan: Air Marshal M. S. Boparai Award, Ocular Trauma Society of India, 2011 | Wikipedia awards table (spelt "Bopari" there) |
| Natarajan: Achievement Award, Asia-Pacific Academy of Ophthalmology | ESASO faculty profile |
| Natarajan: Managing Trustee, Aditya Jyot Foundation for Twinkling Little Eyes, set up 2005 | ESASO faculty profile ("established in 2005") |
| Natarajan: free clinic in Dharavi; free camps in Mankhurd and Govandi | Wikipedia |

---

## 4. Removed because they were not real or could not be verified

| What was on the site | Why it was removed |
|---|---|
| Meals counter that kept ticking up past the published total (≈31.78 million) | An estimate, not a published figure. The counter now counts up to the verified total and stops. |
| 31,192,568 meals and the October 2026 city split (1 Dec) | Issue 92 was not on the website. **Resolved 2 Dec:** Issue 93 prints the Issue 92 total, so 31,192,568 is back on the meals chart as the October point. The headline is now Issue 93's 31,623,867. |
| "7.1 lakh meals a month", "23,500 meals a day" | Worked out from the October figure above. Replaced by the Samachar's own "nearly 15,000 meals a day". |
| ₹8,360 a child a year, ₹28.4 lakh a school a year, ₹2.86 crore a month, "209 school days" | Pricing assumptions from the sample build, not Roti Foundation figures. Replaced by ₹40 arithmetic. |
| "Two hospitals" | The "2" in the Samachar is a page number. |
| GJNRF van, October 2026 | Could not be confirmed. (GJNRF and Bharat Diamond Bourse did donate two vans earlier, per Solitaire magazine, but the date is unclear.) |
| "Approved by the Managing Trustee on 5 November 2026" | Never happened. The fact sheet is now marked as a draft for approval. |
| Hunger Watch counters ("food wasted since you opened this page") | Simulated from yearly figures. Replaced by the published figures themselves. |
| "Today in the kitchen" (14,820 meals, 9 vans, 41 schools, 63 volunteers) | Illustrative numbers. Section removed. |
| Sample donor dashboard (Priya, 225 meals, ₹9,000, receipt numbers) | Invented. "My account" was then limited to the visitor's own demo gifts, and on 2 Dec 2026 taken off the site. |
| Sample CSR dashboard (71,060 meals, 41,820 delivered, ₹16.7 lakh) | Invented. The dashboard layout stays, with no figures. |
| Volunteer seat counts and shift times | Generated at random. Removed; shift types only. |
| Drive leaderboard (2,140 kg and so on) and "38% collected" | Invented. A new drive now starts at 0 kg. |
| "1 kg = 4 meals" conversion on the drive kit | Not a published figure. |
| Demo UPI ID "rotibank@rbl" | Not a real UPI ID, and could mislead someone into paying it. |
| GHI bars for 2008, 2016, 2025 | Mixed scores from different GHI reports, which the GHI says is not valid. |
| "Every month since 2019" (Samachar) | The archive has gaps (for example, 2019 has May, June, July, September and December). |
| "3 special editions" | There are 2 (World Food Day and Independence Day, 2022). |
| "First Samachar in May 2019" | May 2019 is Issue 6, so earlier issues existed. |
| Founder page: "Joint Commissioner (Crime) 1998–2001", "DGP from 31 May 2010", "Joint Director, CBI (West Zone)", "60 to 90 minutes", "February 2019" 80G date, "45 to 50 partner NGOs", the launch partners' names, "chapters in Nagpur, Coimbatore, Hyderabad and Chennai" in 2023 | Could not be confirmed from a published source. |
| "UPI in under a minute", "receipt in minutes", "replies within two working days", "in two minutes" | Service promises Roti Foundation Mumbai has not made. |
| 80G receipt "on WhatsApp", "as soon as you pay", "Form 10BE before 31 May", "We send you photos from the day", "updates from the schools you support", "reminders on WhatsApp", "we pick up and weigh in" | Service promises nobody has committed to. The site now says only that donations are eligible for 80G and that the receipt is emailed (the team must do this, see section 5). |
| Fake OTP check on the mobile number, sample UPI QR code, card field, "Stored encrypted", "stored in India, download or delete at any time" | Demo devices or claims about data handling that have not been set up. Payment now runs through Razorpay Checkout. |
| "Audited accounts, last three years" (About) and "Children's privacy … documented consent" (About, Gallery) | No accounts are published and the consent process is not documented anywhere public. Removed until the client confirms. |
| Samachar subscriptions (WhatsApp and email) | No subscription list exists. Replaced by links to read the latest issue. |
| "In the new site …" and "How it works in WordPress" (Impact, Fact sheet) | Pitch copy addressed to the client, not to visitors. Rewritten for Impact; the WordPress section shows only in the preview build. |
| "₹40 … to cook and deliver" | The Samachar says only "cost of a nutritious meal for a child". |
| Wrong social handles (facebook.com/rotibankfdn, x.com/rotibankfdn) | Issue 93 gives facebook.com/rotibankfoundation and x.com/rotibankindia. |
| Trustees page, never published: "27,000 surgeries", Retina Hall of Fame, Gusi Peace Prize "first Indian", "FICCI Western Region Council" | The surgery count appears only in self-published profiles; the other two could not be confirmed; "Western Region Council" was a guess at what "WRC" stands for. |

---

## 5. Waiting for the client

1. **Done 3 Dec: the four registration documents** are in `src/assets/docs/` and can be downloaded from the About page (and the CSR draft).
1. **80G receipts by email.** The Give page now tells donors their 80G receipt is emailed. Someone on the team must own this (from the Razorpay dashboard, where every payment carries the donor's PAN and address), or it must be automated.
1. **Policy pages for Razorpay activation:** privacy policy, terms, refund and cancellation policy, and contact page, in the client's own words.
1. **Done 3 Dec: Samachar Issues 89 to 92** are in the archive. All older issues are now hosted on this site too, at their old addresses under `/wp-content/uploads/`, so links already shared keep working after the domain moves.
1. **Samachar 80G URN.** Issue 93 prints AADTR4438GF20217; the current certificate says AADTR4438G25MB02. Use the new URN from Issue 94.
1. **The current site's About page** says "31.1 million meals across seven states" and "28,000 nutritious meals daily". The Samachar says seven cities in five states and nearly 15,000 meals a day from the Mumbai kitchen. The demo follows the Samachar; the client may want to correct their current About page.
2. **The school map.** The client's map has 44 unique locations, against 53 schools in Issue 88. One school (Pratiksha Nagar BMC School) also had pins in both Sion and Goregaon.
3. **Registrations.** Done 3 Dec, from the certificates: trust registration, 12A, 80G and CSR-1 are on the About page with downloads.
4. **Average school size (340).** This is arithmetic. If the team has actual enrolment per school, the CSR figures can use it instead.
