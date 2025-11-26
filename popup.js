let currentData = [];

document.getElementById("scanBtn").addEventListener("click", () => {
    const scanBtn = document.getElementById("scanBtn");
    const resultBox = document.getElementById("resultBox");
    
    // Disable button and show loading state
    scanBtn.disabled = true;
    scanBtn.innerText = "Scanning...";
    resultBox.style.display = "none";
    
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) {
            scanBtn.disabled = false;
            scanBtn.innerText = "Start Scan";
            alert("No active tab found");
            return;
        }
        
        chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: startScraping
        }, (results) => {
            if (chrome.runtime.lastError) {
                console.error("Script execution error:", chrome.runtime.lastError);
                scanBtn.disabled = false;
                scanBtn.innerText = "Start Scan";
                alert("Error: " + chrome.runtime.lastError.message);
            }
        });
    });
});

function startScraping() {
    window.dispatchEvent(new CustomEvent("START_SCRAPING"));
}

chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "SCRAPED_DATA") {
        const scanBtn = document.getElementById("scanBtn");
        const resultBox = document.getElementById("resultBox");
        
        // Re-enable button
        scanBtn.disabled = false;
        scanBtn.innerText = "Start Scan";
        
        // Show results
        resultBox.style.display = "block";
        currentData = msg.data || [];

        document.getElementById("totalCount").innerText = currentData.length;

        let tbody = document.querySelector("#dataTable tbody");
        tbody.innerHTML = "";

        if (currentData.length === 0) {
            let tr = document.createElement("tr");
            tr.innerHTML = "<td colspan='5' style='text-align:center;'>No listings found</td>";
            tbody.appendChild(tr);
        } else {
            currentData.forEach((item, index) => {
                try {
                    let tr = document.createElement("tr");
                    tr.innerHTML = `
                        <td>${escapeHtml(item.title || "N/A")}</td>
                        <td>${escapeHtml(item.price || "N/A")}</td>
                        <td>${escapeHtml(item.location || "N/A")}</td>
                        <td>${escapeHtml(item.originalDate || "N/A")}</td>
                        <td>${escapeHtml(item.convertedDate || "N/A")}</td>
                    `;
                    tbody.appendChild(tr);
                } catch (error) {
                    console.error(`Error rendering row ${index}:`, error);
                }
            });
        }

        if (msg.error) {
            console.warn("Scraping warning:", msg.error);
        }
    }
});

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Helper function to escape CSV values
function escapeCSV(value) {
    if (value === null || value === undefined) return "";
    
    value = String(value);
    
    // If contains comma, quote, or newline, wrap in quotes and escape quotes
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
        return '"' + value.replace(/"/g, '""') + '"';
    }
    
    return value;
}

// CSV exporter with proper escaping
function exportCSV(data) {
    if (!data || data.length === 0) {
        alert("No data to export");
        return;
    }

    try {
        let csv = "Title,Price,Location,Original Date,Converted Date\n";

        data.forEach(item => {
            csv += `${escapeCSV(item.title)},${escapeCSV(item.price)},${escapeCSV(item.location)},${escapeCSV(item.originalDate)},${escapeCSV(item.convertedDate)}\n`;
        });

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);

        let a = document.createElement("a");
        a.href = url;
        a.download = `fb_marketplace_listings_${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("CSV export error:", error);
        alert("Error exporting CSV: " + error.message);
    }
}

// Export button handler
document.getElementById("exportBtn").addEventListener("click", () => {
    exportCSV(currentData);
});
