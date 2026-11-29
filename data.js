
/* ==================================================
   DDOS - BUSINESS DATA
   Period: November 2026
   Data Type: Illustrative Sample Figures
   Important: Not Actual POS Records
================================================== */


// ==================================================
// 0. PROJECT DATA SETTINGS
// ==================================================

const DDOS_DATA_SETTINGS = {
    projectName: "DDos",
    projectType: "Small Business Performance Dashboard",
    period: "November 2026",
    currency: "EGP",
    dataType: "Illustrative Sample Data",
    isActualPOSData: false,
    expectedDays: 30,
    expectedCups: 877,
    expectedRevenue: 79545,
    expectedExpenses: 52500,
    tolerance: 0.01
};


// ==================================================
// 1. ESTIMATED EXPENSES
// ==================================================

const expenseData = {

    period: DDOS_DATA_SETTINGS.period,
    type: "Estimated",
    currency: DDOS_DATA_SETTINGS.currency,

    items: [
        { category: "Rent", description: "Monthly rent", cost: 15000 },
        { category: "Salaries", description: "Staff salaries", cost: 23500 },
        { category: "Supplies", description: "Coffee & milk", cost: 4000 },
        { category: "Supplies", description: "Matcha & syrups", cost: 2000 },
        { category: "Supplies", description: "Ice & sugar", cost: 1500 },
        { category: "Packaging", description: "Cups, straws & napkins", cost: 2500 },
        { category: "Utilities", description: "Electricity, water & internet", cost: 3000 },
        { category: "Other", description: "Maintenance", cost: 1000 }
    ],

    get total() {
        return this.items.reduce(
            (sum, item) => sum + item.cost,
            0
        );
    },

    get categoryTotals() {

        return this.items.reduce((result, item) => {

            result[item.category] =
                (result[item.category] || 0) + item.cost;

            return result;

        }, {});

    },

    get averageDailyExpenses() {
        return this.total / DDOS_DATA_SETTINGS.expectedDays;
    }

};


// ==================================================
// 2. DAILY SALES REVENUE
// Calculated from product quantities × menu prices
// ==================================================

const dailySalesData = {

    period: DDOS_DATA_SETTINGS.period,

    labels: [
        "Nov 1", "Nov 2", "Nov 3", "Nov 4", "Nov 5",
        "Nov 6", "Nov 7", "Nov 8", "Nov 9", "Nov 10",
        "Nov 11", "Nov 12", "Nov 13", "Nov 14", "Nov 15",
        "Nov 16", "Nov 17", "Nov 18", "Nov 19", "Nov 20",
        "Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25",
        "Nov 26", "Nov 27", "Nov 28", "Nov 29", "Nov 30"
    ],

    hotRevenue: [
        1120, 1025, 1050, 770, 1300,
        655, 1105, 1120, 845, 695,
        990, 1220, 1655, 1220, 1435,
        1585, 1320, 770, 1605, 1055,
        1355, 955, 525, 780, 1795,
        1075, 1145, 875, 1060, 615
    ],

    coldRevenue: [
        1490, 1350, 1805, 1475, 1905,
        2435, 1550, 1355, 1785, 1075,
        1065, 1770, 2570, 1690, 1480,
        1650, 1845, 1045, 2385, 1175,
        1450, 1710, 1375, 1400, 1485,
        1740, 1795, 620, 1175, 1175
    ],

    // Combined revenue for each day
    get revenue() {

        return this.hotRevenue.map(
            (value, index) => value + this.coldRevenue[index]
        );

    },

    get totalHotRevenue() {

        return this.hotRevenue.reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalColdRevenue() {

        return this.coldRevenue.reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalRevenue() {

        return this.revenue.reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get averageDailyRevenue() {
        return this.totalRevenue / this.labels.length;
    },

    get bestSalesDayIndex() {
        return this.revenue.indexOf(Math.max(...this.revenue));
    },

    get worstSalesDayIndex() {
        return this.revenue.indexOf(Math.min(...this.revenue));
    },

    get bestSalesDay() {

        const index = this.bestSalesDayIndex;

        return {
            date: this.labels[index],
            revenue: this.revenue[index]
        };

    },

    get worstSalesDay() {

        const index = this.worstSalesDayIndex;

        return {
            date: this.labels[index],
            revenue: this.revenue[index]
        };

    },

    get records() {

        return this.labels.map((date, index) => ({

            date,
            hotRevenue: this.hotRevenue[index],
            coldRevenue: this.coldRevenue[index],
            totalRevenue: this.revenue[index]

        }));

    }

};


// ==================================================
// 3. PRODUCT SALES SUMMARY
// Quantities by size from the supplied sales tables
// ==================================================

const productsData = {

    labels: [
        "Espresso",
        "Espresso Macchiato",
        "Cortado",
        "Flat White",
        "Cappuccino",
        "Caffè Latte",
        "Caffè Mocha",
        "Caramel Latte",

        "Iced Americano",
        "Iced Latte",
        "Iced Spanish Latte",
        "Iced Mocha",
        "Iced Caramel Macchiato",
        "Iced White Mocha",
        "Cold Brew",
        "Iced Coconut Latte"
    ],

    categories: [
        "Hot", "Hot", "Hot", "Hot",
        "Hot", "Hot", "Hot", "Hot",

        "Cold", "Cold", "Cold", "Cold",
        "Cold", "Cold", "Cold", "Cold"
    ],

    medium: [
        27, 13, 13, 23, 47, 29, 17, 20,
        16, 47, 42, 31, 36, 13, 21, 24
    ],

    large: [
        31, 17, 15, 10, 45, 33, 30, 32,
        35, 49, 55, 28, 33, 21, 8, 16
    ],

    mediumPrices: [
        60, 65, 65, 70, 75, 75, 85, 85,
        70, 80, 95, 95, 100, 105, 90, 100
    ],

    largePrices: [
        75, 80, 80, 85, 90, 90, 100, 100,
        85, 95, 110, 110, 115, 120, 105, 115
    ],

    // Total quantity sold for each product
    get quantities() {

        return this.medium.map(
            (value, index) => value + this.large[index]
        );

    },

    // Revenue generated by each product
    get revenue() {

        return this.medium.map((value, index) =>

            value * this.mediumPrices[index] +
            this.large[index] * this.largePrices[index]

        );

    },

    // Product details
    get items() {

        return this.labels.map((name, index) => ({

            name,
            category: this.categories[index],

            mediumQuantity: this.medium[index],
            largeQuantity: this.large[index],

            totalQuantity: this.quantities[index],

            mediumPrice: this.mediumPrices[index],
            largePrice: this.largePrices[index],

            totalRevenue: this.revenue[index]

        }));

    },

    get totalCups() {

        return this.quantities.reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalHotCups() {

        return this.quantities.slice(0, 8).reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalColdCups() {

        return this.quantities.slice(8).reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalRevenue() {

        return this.revenue.reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalHotRevenue() {

        return this.revenue.slice(0, 8).reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get totalColdRevenue() {

        return this.revenue.slice(8).reduce(
            (sum, value) => sum + value,
            0
        );

    },

    get bestProductIndex() {

        return this.quantities.indexOf(
            Math.max(...this.quantities)
        );

    },

    get bestProduct() {
        return this.labels[this.bestProductIndex];
    },

    get bestProductQuantity() {
        return this.quantities[this.bestProductIndex];
    },

    get bestProductRevenue() {
        return this.revenue[this.bestProductIndex];
    },

    get hotProducts() {

        return this.items.filter(
            item => item.category === "Hot"
        );

    },

    get coldProducts() {

        return this.items.filter(
            item => item.category === "Cold"
        );

    },

    get topProducts() {

        return [...this.items].sort(
            (a, b) => b.totalQuantity - a.totalQuantity
        );

    }

};


// ==================================================
// 4. BUSINESS SUMMARY
// ==================================================

const businessSummary = {

    get totalRevenue() {
        return dailySalesData.totalRevenue;
    },

    get totalHotRevenue() {
        return dailySalesData.totalHotRevenue;
    },

    get totalColdRevenue() {
        return dailySalesData.totalColdRevenue;
    },

    get totalExpenses() {
        return expenseData.total;
    },

    get estimatedProfit() {

        return this.totalRevenue - this.totalExpenses;

    },

    get estimatedProfitMargin() {

        if (this.totalRevenue === 0) return 0;

        return (
            this.estimatedProfit / this.totalRevenue
        ) * 100;

    },

    get totalCups() {
        return productsData.totalCups;
    },

    get totalHotCups() {
        return productsData.totalHotCups;
    },

    get totalColdCups() {
        return productsData.totalColdCups;
    },

    get bestProduct() {
        return productsData.bestProduct;
    },

    get bestProductQuantity() {
        return productsData.bestProductQuantity;
    },

    get averageDailyRevenue() {
        return dailySalesData.averageDailyRevenue;
    },

    get averageDailyCups() {

        return this.totalCups /
            dailySalesData.labels.length;

    }

};


// ==================================================
// 5. BUSINESS INSIGHTS
// Calculated from the sample business data
// ==================================================

const businessInsights = {

    get bestProduct() {

        return {
            name: productsData.bestProduct,
            quantity: productsData.bestProductQuantity
        };

    },

    get topProducts() {
        return productsData.topProducts.slice(0, 5);
    },

    get categoryComparison() {

        return {

            hot: {
                revenue: businessSummary.totalHotRevenue,
                cups: businessSummary.totalHotCups
            },

            cold: {
                revenue: businessSummary.totalColdRevenue,
                cups: businessSummary.totalColdCups
            }

        };

    },

    get leadingCategory() {

        return businessSummary.totalColdCups >
            businessSummary.totalHotCups
            ? "Cold Drinks"
            : "Hot Drinks";

    },

    get bestSalesDay() {
        return dailySalesData.bestSalesDay;
    },

    get worstSalesDay() {
        return dailySalesData.worstSalesDay;
    },

    get recommendations() {

        return [

            {
                title: "Monitor Best-Selling Products",
                description:
                    `Monitor the demand for ${productsData.bestProduct} (${productsData.bestProductQuantity} cups) and maintain sufficient ingredients.`
            },

            {
                title: "Review Product Category Performance",
                description:
                    `${this.leadingCategory} have the higher sales volume. Review customer demand and product availability.`
            },

            {
                title: "Review Low-Revenue Days",
                description:
                    `${dailySalesData.worstSalesDay.date} recorded the lowest daily revenue. Review possible reasons before making operational changes.`
            }

        ];

    }

};


// ==================================================
// 6. DATA VALIDATION
// ==================================================

const dataValidation = {

    // Check daily sales array lengths
    get dailyRecordsMatch() {

        return (
            dailySalesData.labels.length ===
                dailySalesData.hotRevenue.length &&

            dailySalesData.labels.length ===
                dailySalesData.coldRevenue.length &&

            dailySalesData.labels.length ===
                dailySalesData.revenue.length &&

            dailySalesData.labels.length ===
                DDOS_DATA_SETTINGS.expectedDays
        );

    },

    // Check product array lengths
    get productArraysMatch() {

        const expectedLength = productsData.labels.length;

        return [

            productsData.categories,
            productsData.medium,
            productsData.large,
            productsData.mediumPrices,
            productsData.largePrices,
            productsData.quantities,
            productsData.revenue

        ].every(array => array.length === expectedLength);

    },

    // Check that all sales and prices are valid numbers
    get numericValuesValid() {

        const values = [

            ...dailySalesData.hotRevenue,
            ...dailySalesData.coldRevenue,

            ...productsData.medium,
            ...productsData.large,

            ...productsData.mediumPrices,
            ...productsData.largePrices,

            ...expenseData.items.map(item => item.cost)

        ];

        return values.every(value =>
            Number.isFinite(value) && value >= 0
        );

    },

    // Check expense records
    get expensesValid() {

        return expenseData.items.every(item =>
            typeof item.category === "string" &&
            item.category.trim() !== "" &&
            Number.isFinite(item.cost) &&
            item.cost >= 0
        );

    },

    // Check total revenue consistency
    get revenueMatches() {

        return Math.abs(
            dailySalesData.totalRevenue -
            productsData.totalRevenue
        ) <= DDOS_DATA_SETTINGS.tolerance;

    },

    // Check hot and cold revenue consistency
    get categoryRevenueMatches() {

        return (

            Math.abs(
                dailySalesData.totalHotRevenue -
                productsData.totalHotRevenue
            ) <= DDOS_DATA_SETTINGS.tolerance &&

            Math.abs(
                dailySalesData.totalColdRevenue -
                productsData.totalColdRevenue
            ) <= DDOS_DATA_SETTINGS.tolerance

        );

    },

    // Check total cups
    get cupsMatch() {

        return (
            productsData.totalCups ===
            DDOS_DATA_SETTINGS.expectedCups
        );

    },

    // Check hot and cold cup totals
    get categoryCupsMatch() {

        return (
            productsData.totalHotCups +
            productsData.totalColdCups ===
            productsData.totalCups
        );

    },

    // Check estimated expenses
    get expensesMatch() {

        return Math.abs(
            expenseData.total -
            DDOS_DATA_SETTINGS.expectedExpenses
        ) <= DDOS_DATA_SETTINGS.tolerance;

    },

    // Check expected total revenue
    get expectedRevenueMatches() {

        return Math.abs(
            dailySalesData.totalRevenue -
            DDOS_DATA_SETTINGS.expectedRevenue
        ) <= DDOS_DATA_SETTINGS.tolerance;

    },

    // Collect all validation errors
    get errors() {

        const errors = [];

        if (!this.dailyRecordsMatch)
            errors.push("Daily sales records have inconsistent lengths.");

        if (!this.productArraysMatch)
            errors.push("Product arrays have inconsistent lengths.");

        if (!this.numericValuesValid)
            errors.push("Invalid or negative numeric values were found.");

        if (!this.expensesValid)
            errors.push("One or more expense records are invalid.");

        if (!this.revenueMatches)
            errors.push("Product revenue does not match daily revenue.");

        if (!this.categoryRevenueMatches)
            errors.push("Hot/Cold category revenue does not match.");

        if (!this.cupsMatch)
            errors.push("Total cups do not match the expected total.");

        if (!this.categoryCupsMatch)
            errors.push("Hot and Cold cup totals are inconsistent.");

        if (!this.expensesMatch)
            errors.push("Estimated expenses do not match the expected total.");

        if (!this.expectedRevenueMatches)
            errors.push("Total revenue does not match the expected total.");

        return errors;

    },

    get isValid() {
        return this.errors.length === 0;
    }

};


// ==================================================
// 7. DATA VALIDATION REPORT
// ==================================================

console.log("====================================");
console.log("DDos Business Data Report");
console.log("====================================");

console.log("Project:", DDOS_DATA_SETTINGS.projectName);
console.log("Period:", DDOS_DATA_SETTINGS.period);
console.log("Data Type:", DDOS_DATA_SETTINGS.dataType);

console.log("------------------------------------");

console.log("Business Summary:", businessSummary);

console.log("------------------------------------");

console.log("Expense Breakdown:", expenseData.categoryTotals);

console.log("------------------------------------");

console.log("Business Insights:", businessInsights);

console.log("------------------------------------");

console.log("Data Validation:", {

    dailyRecordsMatch: dataValidation.dailyRecordsMatch,
    productArraysMatch: dataValidation.productArraysMatch,
    numericValuesValid: dataValidation.numericValuesValid,
    expensesValid: dataValidation.expensesValid,
    revenueMatches: dataValidation.revenueMatches,
    categoryRevenueMatches: dataValidation.categoryRevenueMatches,
    cupsMatch: dataValidation.cupsMatch,
    categoryCupsMatch: dataValidation.categoryCupsMatch,
    expensesMatch: dataValidation.expensesMatch,
    expectedRevenueMatches: dataValidation.expectedRevenueMatches,
    isValid: dataValidation.isValid,
    errors: dataValidation.errors

});

if (dataValidation.isValid) {

    console.log(
        "%cDDos Data Validation Passed!",
        "color: green; font-weight: bold;"
    );

} else {

    console.error(
        "DDos Data Validation Failed:",
        dataValidation.errors
    );

}

console.log("====================================");
