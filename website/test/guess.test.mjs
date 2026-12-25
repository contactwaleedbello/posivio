// What the words of a CV or a website suggest. Every person, group and number here is made up.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLACES, TOPICS } from "../lib/fit.mjs";
import { guess, places } from "../scripts/guess.js";

// name, words, who, where, topics that must be among those suggested
const CVS = [
  ["ghana lecturer", `Dr. Ama Boateng
Department of Crop Science, University of Ghana, Legon, Accra
+233 24 555 0101 | ama@example.org

Education
PhD Plant Pathology, University of Reading, UK, 2015
MSc Crop Science, University of Ghana, 2010

Experience
Senior Lecturer, University of Ghana, 2018 – present
- Leads field trials on cassava disease with smallholder farmers
- Agricultural extension and crop protection research
Postdoctoral Fellow, Wageningen University, Netherlands, 2015–2018

Publications
Boateng A. Cassava mosaic disease in farms of Ghana. 2021.`, "researcher", "Ghana", ["food"]],
  ["kenya student", `WANJIRU KAMAU
P.O. Box 100, Nairobi, Kenya
Phone: +254 712 000 000

CAREER OBJECTIVE
Final-year Computer Science student seeking an internship in software development.

EDUCATION
2023 - Present: BSc Computer Science, University of Nairobi
2019 - 2022: KCSE, Alliance Girls High School

SKILLS
Python, JavaScript, machine learning, software testing

PROJECTS
Built a mobile app in Python and trained a machine learning model for maize disease.`, "student", "Kenya", ["science"]],
  ["nigeria nurse", `Curriculum Vitae

Name: Chinedu Okafor
Sex: Male
Date of birth: 4 May 1990
Nationality: Nigerian
Address: 12 Allen Avenue, Ikeja, Lagos
Tel: 08030000000

Work Experience
Registered Nurse, Lagos University Teaching Hospital, 2016 to date
Cares for patients in the maternal health ward and trains nursing staff
Nurse, General Hospital Ikeja, 2013 - 2016

Qualifications
Bachelor of Nursing Science, University of Ibadan`, "person", "Nigeria", ["health"]],
  ["nigerian in london", `Tolu Adeyemi
Flat 3, 20 Mare Street, London E8 1HR | 07700 900123
Nationality: Nigeria

Profile
Marketing manager with ten years in retail and e-commerce.

Employment history
Marketing Manager, Shop Co, London. Jan 2020 – Present
Sales Officer, First Store, Lagos, Nigeria. 2014 – 2019
Sales Assistant, Lagos, Nigeria

Education
BSc Business Administration, University of Lagos, Nigeria`, "person", "England", ["business"]],
  ["edinburgh artist", `Isla Fraser
Visual artist
14 Leith Walk, Edinburgh EH6 5AA

Exhibitions
2025 Solo exhibition, City Gallery
2024 Group show, Museum of Modern Art

Experience
Community arts teacher, 2019 – present
Painting and sculpture workshops at the gallery

Education
BA Fine Art, Glasgow School of Art`, "person", "Scotland", ["arts"]],
  ["us postdoc", `Maria Lopez, PhD
100 Main St, Ann Arbor, MI 48104 | (734) 555-0100

ACADEMIC APPOINTMENTS
Postdoctoral Research Fellow, University of Michigan, 2024–Present

EDUCATION
PhD Molecular Biology, University of Texas, 2024
BS Biology, Universidad de Costa Rica, 2017

PUBLICATIONS
Lopez M. Cancer genomics in patients. Nature 2025.
Lopez M. Laboratory methods for cancer biology. 2024.`, "researcher", "United States", ["science","health"]],
  ["pakistan master", `Ayesha Khan
House 5, Gulberg III, Lahore
+92-300-0000000
ayesha@example.org

Education
MSc Environmental Science, Punjab University, 2024 – present
BSc Geography, 2020 – 2024

Experience
Volunteer, tree planting and forest conservation campaign
Intern, climate and renewable energy desk

Languages
Urdu, English`, "student", "Pakistan", ["climate"]],
  ["malawi teacher", `Grace Phiri
Teacher
Blantyre, Malawi
(+265) 999 000 000

Professional experience
Head teacher, Chilomoni Primary School, 2017 – present. Runs literacy classes for 600 pupils and trains teachers.
Teacher, Limbe Secondary School, 2010 – 2017

References
Mr J. Banda, Lilongwe. Ms K. Mwale, Lusaka, Zambia. +260 97 000 0000`, "person", "Malawi", ["education"]],
  ["uk no nation", `Sam Taylor
sam@example.org | +44 7700 900000 | UK

Work experience
Journalist, freelance, 2018 – present. Investigative reporting for newspapers and radio.
Reporter, local newspaper, 2014–2018

Education
BA English`, "person", "", ["media"]],
  ["jordan name", `Jordan Chad Georgia-Smith
Toronto, ON, Canada
(416) 555-0100

Experience
Software engineer, Maple Software, 2019 – present
Builds machine learning systems in Python

Education
Bachelor of Science, University of Toronto`, "person", "Canada", ["science"]],
  ["jordan country", `Lina Haddad
Amman, Jordan  +962 7 9000 0000

Employment
Programme coordinator, refugee support centre, 2020 – present. Legal aid and human rights training for refugees.

Education
LLB, University of Jordan`, "person", "Jordan", ["rights"]],
  ["brazil moved", `João Silva
joao@example.org

Experience
Data scientist, Berlin, Germany — 2022–present
Software developer, São Paulo, Brazil — 2016–2021
Junior developer, Recife, Brazil — 2014–2016

Education
BSc Computer Engineering, Universidade de São Paulo, Brazil`, "person", "Germany", ["science"]],
  ["short nothing", `Résumé
A. Person
I like work.
Experience
Many things`, "person", "", []],
  ["org profile", `Hope Rising Initiative
Organisational profile
Hope Rising Initiative is a non-governmental organisation registered in Uganda. Our mission is to give girls in Gulu and Kampala a good education.
Our beneficiaries are 2,000 pupils in 14 primary schools. Our donors include local businesses. We train teachers and buy books.
Office: Plot 4, Acacia Avenue, Kampala. +256 700 000000`, "nonprofit", "Uganda", ["education"]],
  ["french cv", `Awa Diop
12 rue 10, Dakar, Sénégal
+221 77 000 00 00

Expérience professionnelle
Ingénieure agronome, 2019 – présent
Formation
Master en agronomie, Université Cheikh Anta Diop`, "person", "Senegal", ["food"]],
  ["india phd", `Priya Raman
PhD candidate, Indian Institute of Science, Bengaluru 560012
priya@example.org

Research interests: quantum computing, physics

Education
PhD Physics (expected 2027)
MSc Physics, University of Hyderabad

Teaching
Teaching assistant, quantum physics laboratory, 2024 – present`, "student", "India", ["science"]],
  ["tanzania farm", `NEEMA MUSHI
Agronomist
Arusha, Tanzania · +255 754 000 000 · neema@example.org

SUMMARY
Agronomist who helps smallholder farmers grow more with less water.

EXPERIENCE
Field Officer, Green Acres Tanzania · 2021 – Present
Trained 900 farmers in drip irrigation and soil care.
Intern, Ministry of Agriculture, Dodoma · 2020

EDUCATION
BSc Agronomy, Sokoine University of Agriculture, 2016 – 2020`, "person", "Tanzania", ["food"]],
  ["two column", `Contact
+27 82 000 0000
thandi@example.org
Johannesburg

Skills
Writing
Editing
Podcasts

Thandi Mokoena
Journalist

Work Experience
Senior reporter, City Daily, 2019 – now
Investigative stories on housing and courts for the newspaper and its podcast.
Reporter, Community Radio, 2015 – 2019

Education
BA Journalism, Rhodes University, Makhanda`, "person", "South Africa", ["media"]],
  ["rwanda student", `Eric Habimana
Kigali, Rwanda
+250 788 000 000

Personal statement
I am a second-year medical student who wants to work in public health.

Education
University of Rwanda, Medicine and Surgery, 2024 – present

Volunteering
Health educator at a malaria clinic
Hospital ward volunteer, 2023

Languages
Kinyarwanda, French, English`, "student", "Rwanda", ["health"]],
  ["header docx", `Fatima Zahra El Amrani | Rabat, Maroc | +212 6 00 00 00 00
Experience
Project manager, Association for Women's Rights, 2020 – present
Leads gender equality and legal aid work with refugees.
Project assistant, Casablanca, 2017 – 2020

Education
Master in Law, Université Mohammed V`, "person", "Morocco", ["rights"]],
  ["abroad now", `Kwame Mensah
kwame@example.org

Professional Experience
Research Fellow in Marine Ecology, University of Bergen, Norway. 2023 – Present
Studies climate and marine biodiversity.
Research Assistant, University of Cape Coast, Ghana. 2016 – 2018

Education
PhD, Marine Biology, University of Cape Town, 2019 – 2023

Selected publications
Mensah K. (2024) Marine conservation and climate.`, "researcher", "Norway", ["climate"]],
  ["london phd", `Hannah Cole
7 Station Road, Bristol, BS1 6AA

Education
PhD Candidate in Heritage Studies, University of Bristol (2024–present)
MA Museum Studies, 2023

Experience
Curatorial assistant, City Museum, 2021–2023
Helped to plan exhibitions of film and local heritage.`, "student", "England", ["arts"]],
  ["us teacher", `Robert Diaz
55 Oak Avenue, San Antonio, TX 78205
(210) 555-0133

Objective
Elementary school teacher looking for grants for classroom projects.

Work History
Teacher, Lincoln Elementary, 2012 to present
Teaches literacy and maths to school children.

Education
B.A., University of Texas`, "person", "United States", ["education"]],
  ["founder", `Blessing Eze — Founder & CEO
Enugu, Nigeria | blessing@example.org | +234 803 000 0000

Profile
Founder of a start-up that sells solar lamps to small businesses.

Experience
Founder, BrightLamp, 2022 – Present. Raised money from investors and runs sales in 6 states.
Sales manager, Power Co, 2018 – 2022

Education
B.Eng Electrical Engineering, University of Nigeria, Nsukka`, "person", "Nigeria", ["business"]],
  ["civil servant", `CURRICULUM VITAE

Peter Otieno
P.O. Box 7, Kisumu
Cell: 0722 000 000

Work Experience
County water officer, 2015 to date
Plans clean water supply for residents and community groups.

Education Background
BSc Civil Engineering, 2009 – 2013
KCSE 2008

Referees
Dr. A. Were, Kampala, Uganda, +256 772 000 000`, "person", "Kenya", ["community"]],
  ["charity report", `Bright Futures Zambia
Annual report 2025

Bright Futures is a non-profit that keeps girls in school in Ndola and Kitwe.
Our mission is that every girl can finish secondary school.
In 2025 our donors paid for books, tutoring and teacher training for 1,200 school children.
Donations pay for uniforms. Contact: Lusaka, Zambia, +260 97 000 0000`, "nonprofit", "Zambia", ["education"]],
];
const SITES = [
  ["kenya ngo", `Maji Safi Trust
Clean water for every village
Maji Safi Trust is a non-profit working with communities in Turkana. Donate today. Our volunteers dig wells and teach hygiene, so fewer children get disease. Community health workers visit each village. Contact us: Nairobi, +254 700 000000`, "nonprofit", "Kenya", ["health","community"], "www.majisafi.or.ke"],
  ["uk charity", `Green Hands
We plant trees with schools across Yorkshire. Registered charity no. 1234567. Donate. Volunteer with us. Our forest and wildlife projects restore woodland and conservation areas. 4 Mill Lane, Leeds LS1 4AB`, "nonprofit", "England", ["climate"], "greenhands.org.uk"],
  ["shop", `Kitenge Couture | Shop now | Add to cart | Free shipping | Checkout
Handmade dresses from Kampala. Our customers love our products. Retail and wholesale, e-commerce sales. Kampala, Uganda`, "business", "Uganda", ["business"], "kitengecouture.com"],
  ["council", `Leeds City Council
Pay your council tax. Bins and recycling. Housing. Schools. Social care for residents. Merrion House, Leeds LS2 8BB`, "public", "England", ["community"], "www.leeds.gov.uk"],
  ["uni", `University of Cape Town
Research, science and engineering. Study with us. Health sciences and medical school. Rondebosch, Cape Town, South Africa`, "researcher", "South Africa", ["science","health"], "www.uct.ac.za"],
  ["portfolio", `Noor Ali. I'm a filmmaker and photographer based in Dhaka, Bangladesh.
My work: documentary film, music videos, exhibitions. Hire me. noor@example.org +880 1700 000000`, "person", "Bangladesh", ["arts"], "noorfilms.com"],
  ["startup", "Solarly. Affordable solar for homes. Book a demo. Pricing. Our customers save 40%. Solarly Ltd, 10 Marina Road, Lagos, Nigeria. Renewable clean energy for small business.", "business", "Nigeria", ["climate"], "solarly.io"],
  ["us501", "River Kids Fund is a 501(c)(3) nonprofit. Donate. After-school tutoring and literacy for school children in Columbus. PO Box 12, Columbus, OH 43085", "nonprofit", "United States", ["education"], "riverkidsfund.org"],
  ["vague", "Hello. Welcome to our page. Thanks for coming by. More soon, we promise.", "", "", [], "hello.com"],
  ["gh clinic", "Hope Clinic Foundation. Free health checks for mothers in Tamale and Bolgatanga. Donate now. Our volunteers and nurses treat malaria. We are a registered NGO. Location: Tamale, Northern Region, Ghana. +233 37 000 0000", "nonprofit", "Ghana", ["health"], "hopeclinicgh.org"],
  ["agency", "Pixel & Pine is a branding studio in Cardiff. Our clients include cafes and shops. Our services: logo design, websites. Get a quote. Pixel & Pine Ltd, 2 Dock Street, Cardiff CF10 1AA.", "business", "Wales", [], "pixelandpine.co.uk"],
  ["za", "FarmLink connects smallholder farmers to buyers. Pricing. Our customers sell crops and livestock faster. FarmLink (Pty) Ltd. Sign up for a free trial.", "business", "South Africa", ["food"], "farmlink.co.za"],
  ["theatre", "Street Theatre Collective, Belfast BT1 1AA. A registered charity (NIC100000). We make theatre and dance with young people. Donate. Our mission: the arts for everyone. Film nights and music each month.", "nonprofit", "Northern Ireland", ["arts"], "streettheatre.org"],
  ["ministry", "Ministry of Health. Republic of Uganda. Hospitals, vaccines, disease reports and medical supplies.", "public", "Uganda", ["health"], "www.health.go.ug"],
];

test("every place that the questions offer can be found, and no other", () => {
  assert.deepEqual([...places].sort(), PLACES.map((p) => p.place).sort());
});

for (const [name, words, who, place, topics, host] of [...CVS, ...SITES]) test(`${host ? "website" : "CV"}: ${name}`, () => {
  const found = guess(words, host);
  assert.deepEqual([found.who, found.place], [who, place]);
  assert.ok(topics.every((t) => found.topics.includes(t)) && (topics.length || !found.topics.length), `${found.topics} should have ${topics}`);
  assert.ok(found.topics.length <= 3 && found.topics.every((t) => TOPICS.includes(t)));
});

test("it says nothing about a person's sex or age", () => {
  assert.deepEqual(Object.keys(guess("Curriculum Vitae\nSex: Female\nDate of birth: 1 May 2004\nEducation\nLagos")), ["who", "place", "topics"]);
});

test("a heading can have spaces between its letters", () => {
  assert.equal(guess("Ada Obi\nLagos\nE X P E R I E N C E\nNurse\nE D U C A T I O N\nBSc").who, "person");
});

test("no text keeps it busy", () => {
  for (const part of ["a", " ", "\n", "+1", "+1 2 3", "ba student ", "New Mexic", "expected ", "phd ", "E "]) for (const host of ["", "x.org"]) {
    const began = performance.now(); guess(part.repeat(120_000 / part.length), host);
    assert.ok(performance.now() - began < 700, `${JSON.stringify(part)} took ${Math.round(performance.now() - began)} ms`);
  }
});
