
const notificationsList = document.getElementById("notificationsList");
const clearButton = document.getElementById("clearNotifications");

let savedNotifications = [];

// Load notifications from backend
async function loadNotifications() {
    try {
        const response = await fetch("/api/notifications");

        if (!response.ok) {
            throw new Error("Unable to load notifications");
        }

        savedNotifications = await response.json();
        displayNotifications();

    } catch (error) {
        console.error("Notification error:", error);
        notificationsList.textContent = "Could not load notifications.";
    }
}

// Display notifications
function displayNotifications() {
    notificationsList.replaceChildren();

    if (savedNotifications.length === 0) {
        notificationsList.textContent = "No notifications available.";
        return;
    }

    savedNotifications.forEach(function(notification) {
        const card = document.createElement("div");
        card.classList.add("notification-card");

        const heading = document.createElement("h3");
        heading.textContent = notification.title;

        const message = document.createElement("p");
        message.textContent = notification.message;

        const date = document.createElement("small");
        date.textContent = notification.date || "";

        card.append(heading, message, date);
        notificationsList.appendChild(card);
    });
}

// Clear all notifications
clearButton.addEventListener("click", async function() {
    if (!confirm("Are you sure you want to clear all notifications?")) {
        return;
    }

    try {
        const response = await fetch("/api/notifications", {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to clear notifications");
        }

        savedNotifications = [];
        displayNotifications();

        alert("Notifications cleared!");

    } catch (error) {
        console.error(error);
        alert("Could not clear notifications.");
    }
});

// Load notifications when page opens
loadNotifications();
