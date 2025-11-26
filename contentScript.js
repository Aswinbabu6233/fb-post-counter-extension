// Inject utils.js into page context so convertFacebookDate is available
function injectUtils() {
    return new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = chrome.runtime.getURL("utils.js");
        script.onload = () => resolve();
        script.onerror = () => {
            console.error("Failed to load utils.js");
            resolve();
        };
        document.documentElement.appendChild(script);
    });
}

// Listen for popup trigger
window.addEventListener("START_SCRAPING", async () => {
    try {
        console.log("Starting FB Marketplace scan...");
        
        // Ensure utils are loaded
        await injectUtils();
        
        await autoScroll();
        let data = scrapeListings();

        console.log(`Scraped ${data.length} listings`);
        chrome.runtime.sendMessage({ type: "SCRAPED_DATA", data });
    } catch (error) {
        console.error("Scraping error:", error);
        chrome.runtime.sendMessage({ 
            type: "SCRAPED_DATA", 
            data: [],
            error: error.message 
        });
    }
});

// Auto Scroll Function with better detection
async function autoScroll() {
    return new Promise((resolve) => {
        let totalHeight = 0;
        let distance = 600;
        let noChangeCount = 0;
        let lastScrollHeight = 0;

        let timer = setInterval(() => {
            try {
                let scrollHeight = document.documentElement.scrollHeight;
                
                // If scroll height hasn't changed, increment counter
                if (scrollHeight === lastScrollHeight) {
                    noChangeCount++;
                } else {
                    noChangeCount = 0;
                    lastScrollHeight = scrollHeight;
                }

                window.scrollBy(0, distance);
                totalHeight += distance;

                // Stop if no new content for 3 checks or reached bottom
                if (noChangeCount >= 3 || totalHeight >= scrollHeight) {
                    clearInterval(timer);
                    setTimeout(resolve, 1500);
                }
            } catch (error) {
                console.error("Auto-scroll error:", error);
                clearInterval(timer);
                resolve();
            }
        }, 500);
    });
}

// Improved Scraper with better selectors
function scrapeListings() {
    try {
        let cards = document.querySelectorAll("[role='article']");
        let results = [];

        cards.forEach((card, index) => {
            try {
                // Extract title (first text node)
                let title = card.innerText.split("\n")[0]?.trim() || "Unknown";

                // Extract price - look for currency symbols
                let priceElement = Array.from(card.querySelectorAll("span"))
                    .find(span => /[\$€£¥₹]/.test(span.innerText));
                let price = priceElement?.innerText?.trim() || "N/A";

                // Extract date - typically the last span or near bottom
                let allSpans = Array.from(card.querySelectorAll("span"));
                let dateText = "";
                let location = "N/A";
                
                // Look for relative date patterns and location
                for (let i = allSpans.length - 1; i >= 0; i--) {
                    let text = allSpans[i].innerText?.trim() || "";
                    
                    // Check for date pattern
                    if (!dateText && /ago|just now|today|yesterday|month|year|week|day|hour|minute/.test(text.toLowerCase())) {
                        dateText = text;
                    }
                    
                    // Look for location (usually contains city/area info, appears before date)
                    // Location typically doesn't have numbers only and isn't a date
                    if (!location || location === "N/A") {
                        if (text && 
                            text.length > 2 && 
                            text.length < 50 && 
                            !/^\d+/.test(text) &&
                            !/ago|just now|today|yesterday/.test(text.toLowerCase()) &&
                            !/[\$€£¥₹]/.test(text)) {
                            
                            // Check if it looks like a location (has spaces or common location words)
                            if (/[a-zA-Z\s,]/.test(text) && !text.match(/^\d+\s*(minutes?|hours?|days?|weeks?|months?|years?)/i)) {
                                location = text;
                            }
                        }
                    }
                }

                if (!dateText) {
                    dateText = allSpans[allSpans.length - 1]?.innerText?.trim() || "";
                }

                let converted = typeof convertFacebookDate === "function" 
                    ? convertFacebookDate(dateText) 
                    : dateText;

                results.push({
                    title,
                    price,
                    originalDate: dateText,
                    convertedDate: converted,
                    location: location
                });
            } catch (error) {
                console.warn(`Error scraping card ${index}:`, error);
            }
        });

        return results;
    } catch (error) {
        console.error("Scraping error:", error);
        return [];
    }
}
