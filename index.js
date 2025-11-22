import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import * as cheerio from "cheerio";
import dotenv from "dotenv";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Utility to scrape a web page and extract text
async function scrapeWebsite(url) {
    try {
        const resp = await fetch(url);
        const html = await resp.text();
        const $ = cheerio.load(html);
        const title = $("title").text() || "";
        const description = $('meta[name="description"]').attr("content") || "";
        let bodyText = $("body").text().replace(/\s+/g, " ").trim();
        bodyText = bodyText.substring(0, 1000); // Limit to 1000 chars
        return { title, description, bodyText };
    } catch (e) {
        return { title: "", description: "", bodyText: "" };
    }
}

// Save generated HTML in memory for seed system (replace with DB if needed)
const generatedSites = new Map();

// Helpers for UX validation (added)
const isValidUrl = (s) => {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};
const wordCount = (t) => (t?.trim()?.match(/\S+/g) || []).length;

// Main endpoint
app.post("/api/generate", async (req, res) => {
    const { url, prompt, seed } = req.body;

    if (seed && generatedSites.has(seed)) {
        // Return saved result by seed
        return res.json(generatedSites.get(seed));
    }

    // ---- UX VALIDATIONS (added) ----
    if (!url && !prompt) {
      return res.status(400).json({ error: "No input provided" });
    }
    if (url && !isValidUrl(url)) {
      return res.status(400).json({
        error: "INVALID_URL",
        message: "Please enter a valid URL (starting with http:// or https://)."
      });
    }
    if (!url && prompt && wordCount(prompt) < 11) {
      return res.status(400).json({
        error: "PROMPT_TOO_SHORT",
        message: "Please enter at least 11 words for text generation.",
        minWords: 11
      });
    }
    // ---- END VALIDATIONS ----

    let context = "";
    if (url) {
        const { title, description, bodyText } = await scrapeWebsite(url);
        context = `Business Name: ${title}\nDescription: ${description}\nContent: ${bodyText}`;
    } else if (prompt) {
        context = prompt;
    } else {
        return res.status(400).json({ error: "No input provided" });
    }

    // ---- PROMPT AREA ----
    // You can paste your long prompt here or keep it simple for testing
    // Example placeholder:
const basePrompt = `
${url} - please open this webpage, read all the info in it and answer these questions (give direct answers, don't change any existing wording):


1. Business & Branding

    What is the name of the business or website?

    What is the core mission or purpose of the business?

    Who is the target audience?

    What values or messages should the homepage convey?

    How does the business differentiate itself from competitors?

2. Core Products/Services

    What products or services does the business offer?

    What are the key benefits of these products/services?

    Are there any special features or unique selling points (USPs)?

    Which products/services are the most important or most popular?

    Are there any seasonal promotions or current offers?

3. Call to Action (CTA)

    What action do you want visitors to take on the homepage? (e.g., sign up, buy, contact, learn more)

    Are there any primary CTAs that should be prominently displayed?

    Are there secondary CTAs that could be useful (e.g., “Learn more” or “See demo”)?

4. Content & Structure

    What types of content are included in the homepage? (e.g., text, testimonials, blogs, case studies, FAQs, etc.)

    How is the content organized or segmented? (e.g., product features, customer reviews, about section)

    Is there an introductory message or tagline that captures the essence of the website?

    What keywords or phrases should be emphasized for SEO?

5. User Flow & Navigation

    How should the user navigate the website? What sections are most important?

    Are there any specific user flows that should be followed? (e.g., from product overview to purchase)

    Are there clear navigation elements (menu, search bar, etc.)? How are they structured?

    Is there a need for any special categories or sub-sections? (e.g., “About Us,” “Contact,” “Blog,” “FAQ,” etc.)

6. Tone & Voice

    What tone and voice should the website use? (e.g., formal, friendly, casual, professional)

    Should the language be more conversational, or is it more authoritative/technical?

    Are there any specific words or phrases to avoid?

7. Brand Personality & Visual Design (Text-based Interpretation)

    How should the website feel overall? (e.g., modern, professional, playful, innovative, welcoming)

    Are there any emotional responses you want to evoke? (e.g., trust, excitement, curiosity)

    What kind of "vibe" should the website have based on the content? Is it bold, minimal, energetic, or luxurious?

8. Competitor & Market Context

    Who are the main competitors, and how do they present themselves online?

    What do you like or dislike about your competitors’ websites?

    Are there any industry trends or best practices that should influence the design?

9. Technical & Functional Requirements

    Is the website focused on e-commerce, lead generation, information, or something else?

    Are there any required technical features? (e.g., forms, booking systems, integration with CRM)

    What kind of performance goals are important? (e.g., fast load times, mobile responsiveness)

    Are there any specific accessibility or compliance requirements? (e.g., WCAG, GDPR)

10. User Experience & Conversion Optimization

    What are the primary pain points or friction points on the current homepage?

    Are there any user testimonials, reviews, or social proof to highlight?

    Is there an emphasis on trust-building elements, such as security badges or certifications?

    Do you want to include any persuasive copy or urgency tactics? (e.g., “limited time offer,” “sign up today”)

    Should there be any incentives to convert visitors (e.g., discounts, free trials)?

11. Content Update & Maintenance

    How often will the content need to be updated? Is there a blog or news section that requires frequent updates?

    Will there be user-generated content or dynamic content on the homepage?

    Who is responsible for updating the content (e.g., internal team, external agency)?

12. Goals & Metrics

    What are the primary goals for the homepage? (e.g., increased conversions, better brand awareness, higher engagement)

    Are there any specific performance metrics to track? (e.g., bounce rate, time on page, conversion rate)

13. Social Media & External Integration

    Should the homepage link to social media profiles? If so, which platforms are most important?

    Are there any external integrations to consider (e.g., a blog, customer service chat, or newsletter signup)?

    Should there be a section for user-generated content or social proof?

14. Future Considerations

    Are there any features or content that should be added in the future, even if they’re not on the current homepage?

    Will the website need to accommodate future business expansion or new product lines?

15. Content Length & Readability

    Should the homepage contain a lot of detailed information, or should it be concise and to the point?

    Is there a need for long-form content or more scannable, chunked content with headings and bullet points?

    Should the content include any media like quotes, customer stories, or detailed explanations?

16. Legal & Compliance

    Are there any legal disclaimers or privacy policies that need to be included on the homepage?

    Should there be a cookie consent banner or other compliance features?

Here is the scraped content:
${context}

---

Now, imagine that the website url and scraped content don't exist, and the only source of information about the website is the questions and answers we just did. From this information, we need to create a polished fully functional HTML home-page (including css and js in the html file). Do not use any outside information, just the info extracted from the questions and answers.

Your reply should only be a polished, bug-free, modern looking and feling, good looking, smooth, spotless ui and ux, SINGLE HTML FILE webpage.

The HTML MUST include:
- CSS (inside <style>), optional JS (inside <script>)
- Polished desktop (1920x1080, 16:9) layout
- Royalty-free images, icon fonts, and subtle animations
- Professional design and graphics
- Assume you are making this for a real client; no lorem ipsum or placeholders.
- Output ONLY valid HTML code, and nothing else. Do NOT include any explanations or markdown, just the code. I don't want answers to my questions, or explanations, or how and why, just a valid done HTML code.
- choose one of the following design languages: Glassmorphism, Neumorphism, Flat Design, Material Design, Asymmetrical Layouts
- Make sure that there are no visible placeholders, like missing images or icons. Please use any resource you can find, or even fill a blank with something unrelated just never leave blank space. For images use any royalty free images website like Unsplash, Pexels, Pixabay, Burst, Freepik, StockSnap.io, Reshot, Flickr, Public Domain Pictures, ISO Republic and so on. For icons use whatever needed, can be google material icons, can be ascii icons, anything, but never anything that does not load.

- When generating <img> tags for the website:

    If you use an online image source (src), add an onerror attribute that loads a local fallback image (such as /fallback1.jpg, /fallback2.jpg, etc.).

    Example: <img src="https://example.com/someimage.jpg" alt="Gym photo" onerror="this.onerror=null;this.src='/fallback1.jpg';">

    If you use a local fallback image and it is also not found, the browser will show the alt text as a last resort.

    Always provide meaningful alt text.

    You can use different fallback images for variety if you want, like /fallback2.jpg, /fallback3.jpg, etc.

    Use this pattern for all images that may not exist online or where the source might be unreliable.

`;
    // Creative/experimental instructions
    const creativeAddon = `
+ use an experimental, creative, unconventional layout, don't make it basic and like it was designed in 2015, take inspiration from modern ui/ux techniques, interesting design choices, while keeping it minimalistic but also interesting. You should experiment with whatever component you think can support the experiment.
+ examples include but are not limited to: nav bar experiments (side nav bars, floating nav bars, disappearing elements, creative and unconventional layouts, free form shapes of elements, free form shapes of pictures, modern interesting animations, different color scheme techniques, borders, app like designs etc etc etc
+ layout experiments might include but are not limited to: split screen, scrollable elements horisontally or vertically, horizontal scroll, diagonal scroll, book like layout, normal top to bottom layout, normal left to right layout etc etc etc

Avoid the following:
- AVOID typical hero image layout
`;

    const normalPrompt = basePrompt;
    const creativePrompt = basePrompt + "\n" + creativeAddon;

    const model = process.env.GEMINI_MODEL || "gemini-2.5-pro";
    const geminiURL = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    async function callGemini(prompt) {
        const geminiRes = await fetch(geminiURL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            }),
        });
        const data = await geminiRes.json();
        if (data.candidates && data.candidates.length > 0) {
            return data.candidates[0].content.parts[0].text;
        }
        return "";
    }

    try {
        // Run both generations in parallel for speed
        const [normalHtml, creativeHtml] = await Promise.all([
            callGemini(normalPrompt),
            callGemini(creativePrompt)
        ]);
        // Return both
        res.json({
            normal: { html: normalHtml },
            creative: { html: creativeHtml }
        });
    } catch (err) {
        res.status(500).json({ error: "Gemini API error", details: err.message });
    }
});

app.listen(PORT, () => {
    console.log("Backend listening on port", PORT);
});
