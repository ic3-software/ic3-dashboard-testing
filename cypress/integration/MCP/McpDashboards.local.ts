// ---------------------------------------------------------------------------------------------------------------------
// The dashboards created by the MCP tools (reporting_*) as seen by the user : the widgets are rendered and a selection
// (filter, chart) is filtering the other widgets.
//
// They are created on the local icCube server, in a new folder each time, by icCubeReportingMF ic3-mcp-reporting
// (`npm run scenarios`), on the schema Sales (LiveDemo).
//
// Not matched by the specPattern of the configs (*.spec.ts) : not run by IntelliJ, GitHub..., run it explicitly :
//
//      npx cypress run --headless --browser chrome --expose mcpFolder=<folder in shared:/mcp-tests> --config baseUrl=http://localhost:8282,specPattern=cypress/integration/MCP/McpDashboards.local.ts
//
// Either the reporting installed on the server (8282 : w/ the user of cypress.env.json) or the dev. servers (3000, 3100).
// ---------------------------------------------------------------------------------------------------------------------

export {};

const FILTER = "ww1";           /* publishes continent */
const KPI = "ww2";              /* filtered by continent */
const COUNTRY_CHART = "ww5";    /* filtered by continent, publishes country */
const CATEGORY_CHART = "ww6";   /* filtered by continent, publishes category */
const TABLE = "ww8";            /* filtered by continent, country, category */

const WIDGETS = ["ww0", FILTER, KPI, "ww3", "ww4", COUNTRY_CHART, CATEGORY_CHART, "ww7", TABLE];

const DASHBOARDS = [
    // The first country of the chart, w/ its cities. Filtered : no role='menuitem' (see selectSingleChartBarInGroup) w/ all the countries.
    {name: "all types", continent: "Africa", cities: ["Alexandria", "Cairo"] /* Egypt */},
    {name: "all types, query wizard", continent: undefined, cities: ["Lyon", "Marseille", "Paris"] /* Top 5 : France */},
];

/**
 * The dashboard "the other types" : the table is filtered by all the other widgets.
 */
const COUNTRIES = "ww26";

const OTHER_FILTERS = {dropdown: "ww2", largeDropdown: "ww3", tree: "ww5", checkbox: "ww6", slider: "ww7", switch: "ww8"};

/** A listitem once there are many of them (amCharts). */
const BAR = "g[role='menuitem'], g[role='listitem']";
const POINT = "circle";

/** Available for the widgets : see reporting_list_themes. */
const A4 = {width: 719, height: 1048};

function countries() {
    return cy.getWidget(COUNTRIES).find(".MuiDataGrid-main");
}

function assertCountry(name: string) {
    cy.assertTableRowCount(COUNTRIES, 1);
    cy.assertTableValue(COUNTRIES, 0, 0, name);
}

/**
 * Still w/ some rows : e.g., not a filter w/o any result.
 */
function assertFilteredBy(select: () => void) {

    countries().invoke("text").then(all => {

        select();

        countries().should("not.have.text", all);
        countries().invoke("attr", "aria-rowcount").then(Number).should("be.greaterThan", 1);
        assertNoError();
    });
}

function clickShape(widgetId: string, shape: string) {
    cy.getWidget(widgetId).find(".ic3WidgetBox-content svg").find(shape).first().click({force: true});
}

function assertCities(count: number, ...first: string[]) {
    cy.assertTableRowCount(TABLE, count);
    first.forEach((city, row) => cy.assertTableValue(TABLE, row, 0, city));
}

function kpiValue() {
    return cy.getWidget(KPI).find(".ic3KpiCard-valueText");
}

function tableContent() {
    return cy.getWidget(TABLE).find(".MuiDataGrid-main");
}

function assertNoError() {
    cy.get('[data-cy="render-error"]').should("not.exist");
}

const ALL_YEARS = ["2018:522150", "2019:1286700", "2020:5448500", "2021:1303900", "2022:453600"];

/**
 * A table w/ the amount by year : e.g., 2019:851900.
 */
function assertYears(table: string, expected: string[]) {
    cy.assertTableRowCount(table, expected.length);
    cy.getWidget(table).find(".MuiDataGrid-row").should($rows => {
        const actual = $rows.toArray().map(row => Array.from(row.querySelectorAll(".MuiDataGrid-cell[data-field]")).map(cell => (cell.textContent ?? "").replace(/[^0-9]/g, "")).filter(Boolean).join(":"));
        expect(actual).to.deep.equal(expected);
    });
    assertNoError();
}

function openDashboard(name: string) {
    cy.login();
    cy.openViewerTestReport(`shared:/mcp-tests/${Cypress.expose("mcpFolder")}/${name}`, true, false);
}

describe("MCP/Dashboards", () => {

    before(function () {

        if (!Cypress.config().baseUrl?.startsWith("http://localhost:")) {
            this.skip();
        }

        expect(Cypress.expose("mcpFolder"), "--expose mcpFolder=...").to.be.a("string");
    });

    describe("date filters", () => {

        /** Each one w/ its table : the amount by year. */
        const PICKERS = {range: ["ww0", "ww1"], day: ["ww2", "ww3"], rangeOfQuery: ["ww4", "ww5"], lastMonth: ["ww6", "ww7"], year: ["ww8", "ww9"], initialDay: ["ww10", "ww11"], shortcut: ["ww12", "ww13"]};

        const RANGE = ["2019:851900", "2020:517750"] /* 1 Jul 2019 - 31 Mar 2020 */;

        beforeEach(() => {
            openDashboard("date filters");
        });

        it("the initial range of the options", () => {
            assertYears(PICKERS.range[1], RANGE);
            cy.assertDatePickerRangeFrom(PICKERS.range[0], "01 Jul 2019");
            cy.assertDatePickerRangeTo(PICKERS.range[0], "31 Mar 2020");
        });

        it("the initial range of the query", () => {
            assertYears(PICKERS.rangeOfQuery[1], RANGE);
        });

        it("the initial range relative to the last date", () => {
            assertYears(PICKERS.lastMonth[1], ["2022:7850"]);
        });

        it("the initial year", () => {
            assertYears(PICKERS.year[1], ["2019:1286700"]);
        });

        it("the initial day", () => {
            assertYears(PICKERS.initialDay[1], ["2018:8000"]);
        });

        it("the initial shortcut : the month before the last date", () => {
            assertYears(PICKERS.shortcut[1], ["2022:17600"]);
            cy.assertDatePickerRangeFrom(PICKERS.shortcut[0], "01 Aug 2022");
            cy.assertDatePickerRangeTo(PICKERS.shortcut[0], "31 Aug 2022");
        });

        it("another shortcut : the year before the one of the last date", () => {
            assertYears(PICKERS.shortcut[1], ["2022:17600"]);

            cy.datePickerChooseShortcut(PICKERS.shortcut[0], "Last year");
            assertYears(PICKERS.shortcut[1], ["2021:1303900"]);
        });

        it("w/o an initial date : not filtered until a day is selected, then cleared", () => {
            assertYears(PICKERS.day[1], ALL_YEARS);

            cy.selectDatePickerFromInput(PICKERS.day[0], "02 Jan 2018");
            assertYears(PICKERS.day[1], ["2018:8000"]);

            cy.clickUserMenuClearSelection(PICKERS.day[0]);
            assertYears(PICKERS.day[1], ALL_YEARS);
        });

        it("another range, then cleared", () => {
            assertYears(PICKERS.range[1], RANGE);

            cy.selectDatePickerRangeFromFromInput(PICKERS.range[0], "01 Jan 2020");
            cy.selectDatePickerRangeToFromInput(PICKERS.range[0], "31 Dec 2020");
            assertYears(PICKERS.range[1], ["2020:5448500"]);

            cy.clickUserMenuClearSelection(PICKERS.range[0]);
            assertYears(PICKERS.range[1], ALL_YEARS);
        });
    });

    describe("filter panels", () => {

        const ALL_COUNTRIES = 31;

        it("the table filtered by its event only", () => {

            openDashboard("filter panel");
            cy.assertTableRowCount("ww1", ALL_COUNTRIES);

            cy.panelFilterAdd("ww0", "Country");
            cy.panelFilterSelectOperatorFromInput("ww0", 0, "starts with");
            cy.panelFilterSetTextFieldValue("ww0", 0, "Fra");

            cy.assertTableRowCount("ww1", 1);
            cy.assertTableValue("ww1", 0, 0, "France");
            cy.assertTableRowCount("ww2", ALL_COUNTRIES);
            assertNoError();
        });

        it("a global one : its initial filters (members, dates, without value), then removed", () => {

            openDashboard("global filter panel");

            cy.assertFilterPanelItems("ww0", ["Country", "Day", "Category"]);
            cy.assertTableRowCount("ww1", 1);
            cy.assertTableValue("ww1", 0, 0, "France");
            assertYears("ww2", ["2019:92250", "2020:137700"]);

            cy.panelFilterRemove("ww0", 1);
            assertYears("ww2", ["2018:123300", "2019:92250", "2020:2860200", "2021:410850", "2022:17550"]);

            cy.panelFilterRemove("ww0", 0);
            cy.assertTableRowCount("ww1", ALL_COUNTRIES);
            assertYears("ww2", ALL_YEARS);
        });

        it("only the operators and the fields allowed", () => {

            openDashboard("filter panel operators");
            cy.assertTableRowCount("ww1", ALL_COUNTRIES);

            cy.getWidget("ww0").find("[data-cy='addFilter']").click();
            cy.get("li.MuiAutocomplete-option").should("have.length", 1).first().click();

            cy.getWidget("ww0").find("[data-cy='operatorSelectorAutocomplete'] input").click();
            cy.get("li.MuiAutocomplete-option").should($options => {
                expect($options.toArray().map(option => option.textContent)).to.deep.equal(["Is Any Of", "Is None Of"]);
            });
        });

        it("a single one : its initial filter, cleared, then another country", () => {

            openDashboard("single panel filter");

            cy.assertTableRowCount("ww1", 1);
            cy.assertTableValue("ww1", 0, 0, "France");
            cy.assertTableRowCount("ww2", ALL_COUNTRIES);

            cy.getWidget("ww0").find("[data-cy='clear-filter']").click();
            cy.assertTableRowCount("ww1", ALL_COUNTRIES);

            cy.singlePanelFilterSetSelection("ww0", ["Egypt"]);
            cy.assertTableRowCount("ww1", 1);
            cy.assertTableValue("ww1", 0, 0, "Egypt");
            cy.assertTableRowCount("ww2", ALL_COUNTRIES);
            assertNoError();
        });
    });

    DASHBOARDS.forEach(({name, continent, cities}) => describe(name, () => {

        beforeEach(() => {
            openDashboard(name);
            assertCities(41, "Alexandria");
        });

        it("all the widgets are rendered", () => {

            WIDGETS.forEach(widgetId => cy.getWidget(widgetId));

            assertNoError();
            cy.get('[data-cy="render-info"]').should("not.exist") /* e.g., no data, waiting for an event */;
        });

        it("the filter : selected, then cleared", () => {

            kpiValue().invoke("text").then(all => {

                cy.selectButton(FILTER, "Europe");

                assertCities(14, "Brussels", "Lyon");
                kpiValue().should("not.have.text", all);

                // Multiple selection.
                cy.keyCtrl(() => {
                    cy.selectButton(FILTER, "Africa");
                });
                assertCities(19, "Alexandria");

                cy.clickUserMenuClearSelection(FILTER);

                assertCities(41, "Alexandria");
                kpiValue().should("have.text", all);
                assertNoError();
            });
        });

        it("a chart : the item clicked", () => {

            if (continent) {
                cy.selectButton(FILTER, continent);
                assertCities(5, "Alexandria");
            }

            kpiValue().invoke("text").then(all => {

                cy.selectSingleChartBarInGroup(COUNTRY_CHART, 0, 0);

                assertCities(cities.length, ...cities);
                kpiValue().should("have.text", all) /* not filtered by country */;
                assertNoError();
            });
        });

        it("another chart : combined with the filter", () => {

            cy.selectButton(FILTER, "Europe");
            assertCities(14, "Brussels", "Lyon");

            tableContent().invoke("text").then(europe => {

                cy.selectSingleChartBarInGroup(CATEGORY_CHART, 0, 0);

                tableContent().should("not.have.text", europe);
                cy.assertTableValue(TABLE, 0, 0, "Brussels");
                assertNoError();
            });
        });

    }));

    describe("the other types", () => {

        beforeEach(() => {
            openDashboard("the other types");
            cy.getWidget(COUNTRIES);
        });

        it("all the widgets are rendered", () => {

            for (let ww = 0; ww <= 26; ww++) {
                cy.getWidget(`ww${ww}`);
            }

            assertNoError();
            cy.get('[data-cy="render-info"]').should("not.exist");
        });

        it("the filters on the countries", () => {

            cy.selectDropdownFromInput(OTHER_FILTERS.dropdown, "France");
            assertCountry("France");
            cy.clickUserMenuClearSelection(OTHER_FILTERS.dropdown);

            // The items are searched by the server.
            cy.selectDropdownFromInputLazy(OTHER_FILTERS.largeDropdown, "Egypt");
            assertCountry("Egypt");
            cy.clickUserMenuClearSelection(OTHER_FILTERS.largeDropdown);

            assertFilteredBy(() => cy.selectTree(OTHER_FILTERS.tree, "control-icons", "Europe"));
            cy.assertTableValue(COUNTRIES, 0, 0, "Belgium");

            assertNoError();
        });

        it("the checkboxes", () => {
            assertFilteredBy(() => cy.getWidget(OTHER_FILTERS.checkbox).find(".ic3WidgetBox-content label[data-name]").first().click());
        });

        it("the slider", () => {
            assertFilteredBy(() => cy.getWidget(OTHER_FILTERS.slider).find(".MuiSlider-markLabel").eq(1).click());
        });

        it("the switch : on, then off", () => {

            countries().invoke("text").then(all => {

                assertFilteredBy(() => cy.clickSwitch(OTHER_FILTERS.switch));
                cy.assertTableValue(COUNTRIES, 0, 0, "Belgium");

                cy.clickSwitch(OTHER_FILTERS.switch);
                countries().should("have.text", all);
            });
        });

        // The item clicked is a country.
        Object.entries({combo: ["ww13", BAR], treemap: ["ww15", BAR], scatter: ["ww16", POINT], bubble: ["ww17", POINT], gantt: ["ww18", BAR], divergentBar: ["ww19", BAR]})
            .forEach(([type, [widgetId, shape]]) => it(`${type} : the country clicked`, () => {
                assertFilteredBy(() => clickShape(widgetId, shape));
                cy.assertTableRowCount(COUNTRIES, 1);
            }));

        // A year or a category : the amounts of the countries.
        Object.entries({area: ["ww9", POINT], stackedArea: ["ww10", POINT], stackedBar: ["ww11", BAR], stackedColumn: ["ww12", BAR], donut: ["ww14", BAR], range: ["ww20", POINT]})
            .forEach(([type, [widgetId, shape]]) => it(`${type} : the item clicked`, () => {
                assertFilteredBy(() => clickShape(widgetId, shape));
            }));
    });

    /**
     * The types not in the dashboards above. Some of them need what the tools cannot set (the widgets being repeated,
     * the dashboard being embedded) : there, to be completed in the Dashboard Editor.
     */
    describe("the remaining types", () => {

        const RENDERED = {geoMap: "ww1", googleMarker: "ww2", googleHeatMap: "ww3", datePicker: "ww5", input: "ww6", image: "ww7", printButton: "ww9", filterPanel: "ww10", singlePanelFilter: "ww11", chatbot: "ww12"};
        const TO_COMPLETE = {repetition: "ww4", embeddedReport: "ww8"};

        beforeEach(() => {
            openDashboard("the remaining types");
            cy.getWidget("ww0");
        });

        it("all the widgets are there", () => {

            Object.values(RENDERED).forEach(widgetId => cy.getWidget(widgetId));
            Object.values(TO_COMPLETE).forEach(widgetId => cy.get(`[data-cy="widget-box-${widgetId}"]`).should("exist"));

            assertNoError();
        });

        it("their options", () => {

            cy.getWidget(RENDERED.datePicker).contains("Since");
            cy.getWidget(RENDERED.input).contains("Your name");
            cy.getWidget(RENDERED.input).find("input").should("have.attr", "placeholder", "e.g., Ada");
            cy.getWidget(RENDERED.image).find("img").should("have.attr", "src").and("match", /^data:image\/gif/);
            cy.getWidget(RENDERED.printButton).contains("Print it", {matchCase: false});
        });

        it("the map : the countries", () => {

            cy.getWidget(RENDERED.geoMap).find(".ic3WidgetBox-content svg path").its("length").should("be.greaterThan", 100);
        });
    });

    it("dashboard to print (A4)", () => {

        const path = `shared:/mcp-tests/${Cypress.expose("mcpFolder")}/dashboard to print (A4)`;

        const assertPages = () => {

            cy.assertPageCount(2);

            // As asked by the scenario : the width (and the height for the table) of the page.
            cy.assertWidgetDetailsEx(0, "ww0", 0, 0, A4.width, 100);
            cy.assertWidgetDetailsEx(0, "ww1", 0, 110, A4.width, 400);
            cy.assertWidgetDetailsEx(1, "ww2", 0, 0, A4.width, A4.height);

            assertNoError();
        };

        cy.login();

        cy.openViewerTestReport(path, true, false);
        assertPages();

        cy.openPrintInBrowserTestReport(path);
        assertPages();
    });

    it("options", () => {

        openDashboard("options");

        // The chart : the title of its axis and, on the left of it, the legend.
        cy.getWidget("ww0").find("[role='switch']").first().then(legend => {
            cy.getWidget("ww0").contains("Sales in USD").should(title => {
                expect(legend[0].getBoundingClientRect().right).to.be.lessThan(title[0].getBoundingClientRect().left);
            });
        });

        // The table : its pages.
        cy.getWidget("ww1").find(".MuiTablePagination-displayedRows").should("contain.text", "25").and("contain.text", "41");

        assertNoError();
    });
});
