function convertFacebookDate(text) {
    if (!text || typeof text !== "string") return "N/A";
    
    text = text.trim().toLowerCase();

    let now = new Date();

    try {
        if (text.includes("just now")) {
            return now.toISOString().split("T")[0];
        }

        // Extract number from text
        let match = text.match(/(\d+)/);
        let num = match ? parseInt(match[1]) : 0;

        if (text.includes("minute")) {
            now.setMinutes(now.getMinutes() - num);
            return now.toISOString().split("T")[0];
        }
        if (text.includes("hour")) {
            now.setHours(now.getHours() - num);
            return now.toISOString().split("T")[0];
        }
        if (text.includes("day")) {
            now.setDate(now.getDate() - num);
            return now.toISOString().split("T")[0];
        }
        if (text.includes("week")) {
            now.setDate(now.getDate() - (num * 7));
            return now.toISOString().split("T")[0];
        }
        if (text.includes("month")) {
            now.setMonth(now.getMonth() - num);
            return now.toISOString().split("T")[0];
        }
        if (text.includes("year")) {
            now.setFullYear(now.getFullYear() - num);
            return now.toISOString().split("T")[0];
        }

        // Fallback → return original text
        return text;
    } catch (error) {
        console.error("Date conversion error:", error);
        return "N/A";
    }
}
