
// =====================================
// 1. DASHBOARD - BUSINESS CALCULATIONS
// =====================================

// Connect Sales Data
const salesData = {
    labels: dailySalesData.labels,
    hotRevenue: dailySalesData.hotRevenue,
    coldRevenue: dailySalesData.coldRevenue,
    revenue: dailySalesData.revenue
};


// Format Numbers
const formatNumber = value =>
    Number(value).toLocaleString("en-US");

const formatEGP = value =>
    formatNumber(value) + " EGP";


// Update Dashboard KPI Cards
const revenueElement = document.getElementById("totalRevenue");
const profitElement = document.getElementById("netProfit");
const cupsElement = document.getElementById("totalCups");
const bestProductElement = document.getElementById("bestProduct");

if (revenueElement) {
    revenueElement.textContent =
        formatEGP(businessSummary.totalRevenue);
}

if (profitElement) {
    profitElement.textContent =
        formatEGP(businessSummary.estimatedProfit);
}

if (cupsElement) {
    cupsElement.textContent =
        formatNumber(businessSummary.totalCups);
}

if (bestProductElement) {
    bestProductElement.textContent =
        `${businessSummary.bestProduct} (${businessSummary.bestProductQuantity})`;
}


// Check Business Data
if (!dataValidation.isValid) {
    console.error("DDos Data Validation Failed:", dataValidation);
} else {
    console.log("DDos Data Validation Passed!");
}


// =====================================
// 2. DASHBOARD CHARTS
// =====================================

if (typeof Chart !== "undefined") {

    const salesCanvas = document.getElementById("salesChart");
    const productsCanvas = document.getElementById("productsChart");
    const financialCanvas = document.getElementById("financialChart");
    const expensesCanvas = document.getElementById("expensesChart");


    // ---------------------------------
    // A. SALES PERFORMANCE - 3 LINES
    // ---------------------------------

    if (salesCanvas) {

        new Chart(salesCanvas, {
            type: "line",

            data: {
                labels: salesData.labels,

                datasets: [

                    {
                        label: "Hot Revenue",
                        data: salesData.hotRevenue,

                        borderColor: "#E58AAE",
                        backgroundColor: "rgba(229, 138, 174, 0.12)",

                        pointBackgroundColor: "#E58AAE",
                        pointBorderColor: "#ffffff",

                        pointRadius: 3,
                        pointHoverRadius: 7,

                        borderWidth: 3,
                        tension: 0.4,
                        fill: false
                    },

                    {
                        label: "Cold Revenue",
                        data: salesData.coldRevenue,

                        borderColor: "#399AD6",
                        backgroundColor: "rgba(57, 154, 214, 0.12)",

                        pointBackgroundColor: "#399AD6",
                        pointBorderColor: "#ffffff",

                        pointRadius: 3,
                        pointHoverRadius: 7,

                        borderWidth: 3,
                        tension: 0.4,
                        fill: false
                    },

                    {
                        label: "Total Revenue",
                        data: salesData.revenue,

                        borderColor: "#45C98A",
                        backgroundColor: "rgba(69, 201, 138, 0.12)",

                        pointBackgroundColor: "#45C98A",
                        pointBorderColor: "#ffffff",

                        pointRadius: 3,
                        pointHoverRadius: 7,

                        borderWidth: 3,
                        tension: 0.4,
                        fill: false
                    }

                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {
                    legend: {
                        display: true,
                        position: "top",

                        labels: {
                            color: "#eeeeee",
                            usePointStyle: true,
                            padding: 20
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                `${context.dataset.label}: ${formatEGP(context.parsed.y)}`
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#c9c0b8"
                        },

                        grid: {
                            color: "rgba(255,255,255,0.06)"
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#c9c0b8",

                            callback: value =>
                                formatNumber(value)
                        },

                        grid: {
                            color: "rgba(255,255,255,0.08)"
                        }
                    }
                }
            }
        });

    }


    // ---------------------------------
    // B. PRODUCTS PERFORMANCE
    // ---------------------------------

    if (productsCanvas) {

        const productColors = [
            "#E58AAE",
            "#399AD6",
            "#45C98A",
            "#D6AD75",
            "#B9854F",
            "#A77BCA",
            "#E5A45D",
            "#69B8B0",
            "#D77B91",
            "#6F9ED6",
            "#8FCB9B",
            "#C9955B",
            "#B58AAE",
            "#77B8D8",
            "#A6B66B",
            "#D68B68"
        ];

        new Chart(productsCanvas, {
            type: "bar",

            data: {
                labels: productsData.labels,

                datasets: [{
                    label: "Quantity Sold",
                    data: productsData.quantities,

                    backgroundColor: productColors,
                    borderRadius: 7,
                    borderSkipped: false
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            color: "#eeeeee"
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#c9c0b8"
                        },

                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#c9c0b8",
                            precision: 0
                        },

                        grid: {
                            color: "rgba(255,255,255,0.08)"
                        }
                    }
                }
            }
        });

    }


    // ---------------------------------
    // C. FINANCIAL OVERVIEW
    // ---------------------------------

    if (financialCanvas) {

        new Chart(financialCanvas, {
            type: "bar",

            data: {
                labels: [
                    "Revenue",
                    "Estimated Expenses",
                    "Estimated Profit"
                ],

                datasets: [{
                    label: "Amount (EGP)",

                    data: [
                        businessSummary.totalRevenue,
                        businessSummary.totalExpenses,
                        businessSummary.estimatedProfit
                    ],

                    backgroundColor: [
                        "#45C98A",
                        "#399AD6",
                        "#E58AAE"
                    ],

                    borderRadius: 9,
                    borderSkipped: false,

                    // Slimmer bars
                    barThickness: 35,
                    maxBarThickness: 40,
                    categoryPercentage: 0.65,
                    barPercentage: 0.7
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                formatEGP(context.parsed.y)
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#eeeeee"
                        },

                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#c9c0b8",

                            callback: value =>
                                formatNumber(value)
                        },

                        grid: {
                            color: "rgba(255,255,255,0.08)"
                        }
                    }
                }
            }
        });

    }


    // ---------------------------------
    // D. EXPENSE BREAKDOWN - DOUGHNUT
    // ---------------------------------

    if (expensesCanvas) {

        const expenseLabels =
            Object.keys(expenseData.categoryTotals);

        const expenseValues =
            Object.values(expenseData.categoryTotals);

        const expenseColors = [
            "#E58AAE",
            "#399AD6",
            "#45C98A",
            "#D6AD75",
            "#A77BCA",
            "#69B8B0"
        ];

        new Chart(expensesCanvas, {

            type: "doughnut",

            data: {
                labels: expenseLabels,

                datasets: [{
                    label: "Expenses",

                    data: expenseValues,

                    backgroundColor: expenseColors,

                    borderColor: "#211914",
                    borderWidth: 3,

                    hoverOffset: 10
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                cutout: "68%",

                plugins: {

                    legend: {
                        display: true,
                        position: "bottom",

                        labels: {
                            color: "#eeeeee",
                            usePointStyle: true,
                            pointStyle: "circle",
                            padding: 16
                        }
                    },

                    tooltip: {

                        callbacks: {

                            label: context => {

                                const value = context.parsed;

                                const total = context.dataset.data.reduce(
                                    (sum, amount) => sum + amount,
                                    0
                                );

                                const percentage =
                                    ((value / total) * 100).toFixed(1);

                                return `${context.label}: ${formatEGP(value)} (${percentage}%)`;
                            }

                        }
                    }

                }
            }

        });

    }

}


// =====================================
// 3. DDOS MENU DATA
// =====================================

const menuData = {

    hot: [

        {
            number: 1,
            name: "Espresso",
            ingredients: "Freshly Ground Coffee",
            mediumPrice: 60,
            largePrice: 75
        },

        {
            number: 2,
            name: "Espresso Macchiato",
            ingredients: "Espresso, Milk Foam",
            mediumPrice: 65,
            largePrice: 80
        },

        {
            number: 3,
            name: "Cortado",
            ingredients: "Espresso, Steamed Milk",
            mediumPrice: 65,
            largePrice: 80
        },

        {
            number: 4,
            name: "Flat White",
            ingredients: "Espresso, Microfoam Milk",
            mediumPrice: 70,
            largePrice: 85
        },

        {
            number: 5,
            name: "Cappuccino",
            ingredients: "Espresso, Steamed Milk, Milk Foam",
            mediumPrice: 75,
            largePrice: 90
        },

        {
            number: 6,
            name: "Caffè Latte",
            ingredients: "Espresso, Steamed Milk",
            mediumPrice: 75,
            largePrice: 90
        },

        {
            number: 7,
            name: "Caffè Mocha",
            ingredients: "Espresso, Chocolate, Steamed Milk",
            mediumPrice: 85,
            largePrice: 100
        },

        {
            number: 8,
            name: "Caramel Latte",
            ingredients: "Espresso, Steamed Milk, Caramel",
            mediumPrice: 85,
            largePrice: 100
        }

    ],

    cold: [

        {
            number: 9,
            name: "Iced Americano",
            ingredients: "Espresso, Cold Water, Ice",
            mediumPrice: 70,
            largePrice: 85
        },

        {
            number: 10,
            name: "Iced Latte",
            ingredients: "Espresso, Cold Milk, Ice",
            mediumPrice: 80,
            largePrice: 95
        },

        {
            number: 11,
            name: "Iced Spanish Latte",
            ingredients: "Espresso, Milk, Condensed Milk, Ice",
            mediumPrice: 95,
            largePrice: 110
        },

        {
            number: 12,
            name: "Iced Mocha",
            ingredients: "Espresso, Chocolate, Milk, Ice",
            mediumPrice: 95,
            largePrice: 110
        },

        {
            number: 13,
            name: "Iced Caramel Macchiato",
            ingredients: "Espresso, Milk, Caramel, Ice",
            mediumPrice: 100,
            largePrice: 115
        },

        {
            number: 14,
            name: "Iced White Mocha",
            ingredients: "Espresso, White Chocolate, Milk, Ice",
            mediumPrice: 105,
            largePrice: 120
        },

        {
            number: 15,
            name: "Cold Brew",
            ingredients: "Cold-Brewed Coffee, Water",
            mediumPrice: 90,
            largePrice: 105
        },

        {
            number: 16,
            name: "Iced Coconut Latte",
            ingredients: "Espresso, Coconut Milk, Ice",
            mediumPrice: 100,
            largePrice: 115
        }

    ]

};


// =====================================
// 4. DISPLAY MENU ITEMS
// =====================================

function displayMenuItems() {

    Object.keys(menuData).forEach(category => {

        const menuContainer = document.getElementById(category + "Menu");

        if (!menuContainer) return;

        menuContainer.innerHTML = menuData[category].map(drink => `

            <div class="menu-item">

                <div class="menu-item-info">

                    <div class="menu-item-name">
                        ${drink.name}
                    </div>

                    <p class="menu-description">
                        ${drink.ingredients}
                    </p>

                </div>

                <div class="menu-price">
                    ${drink.mediumPrice}
                </div>

                <div class="menu-price">
                    ${drink.largePrice}
                </div>

            </div>

        `).join("");

    });

}

displayMenuItems();


// =====================================
// 5. MENU SLIDER
// =====================================

const menuSlides = document.querySelectorAll(".menu-slide");
const menuDots = document.querySelectorAll(".menu-dot");

const nextButton = document.getElementById("nextMenu");
const prevButton = document.getElementById("prevMenu");

let currentMenu = 0;
let menuTimer = null;


function showMenu(index) {

    if (menuSlides.length === 0) return;

    currentMenu = (index + menuSlides.length) % menuSlides.length;

    menuSlides.forEach((slide, i) => {
        slide.classList.toggle("active", i === currentMenu);
    });

    menuDots.forEach((dot, i) => {
        dot.classList.toggle("active", i === currentMenu);
    });

}


function startMenuTimer() {

    if (menuSlides.length === 0) return;

    clearInterval(menuTimer);

    menuTimer = setInterval(() => {
        showMenu(currentMenu + 1);
    }, 5000);

}


if (nextButton) {

    nextButton.addEventListener("click", () => {
        showMenu(currentMenu + 1);
        startMenuTimer();
    });

}


if (prevButton) {

    prevButton.addEventListener("click", () => {
        showMenu(currentMenu - 1);
        startMenuTimer();
    });

}


menuDots.forEach((dot, i) => {

    dot.addEventListener("click", () => {
        showMenu(i);
        startMenuTimer();
    });

});


if (menuSlides.length > 0) {

    showMenu(0);
    startMenuTimer();

}
