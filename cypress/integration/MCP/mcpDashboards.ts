// ---------------------------------------------------------------------------------------------------------------------
// The dashboards created by McpDashboards.spec.ts w/ the MCP tools (reporting_*) : their widgets, as sent by an AI.
// ---------------------------------------------------------------------------------------------------------------------

const SCHEMA = "Sales (LiveDemo)";
const CUBE = "Sales";

/**
 * The widgets of the reporting, by the name used here (title, event) : see reporting_list_widgets.
 */
const TYPES: Record<string, string> = {
    filter: "ic3.FilterButtons",
    filterDropdown: "ic3.FilterAutocomplete",
    filterLargeDropdown: "ic3.FilterAutocompleteLazy",
    filterBarcode: "ic3.FilterBarcodeAutocomplete",
    filterTree: "ic3.FilterTree",
    filterCheckbox: "ic3.FilterCheckboxRadio",
    filterSlider: "ic3.FilterSlider",
    filterSwitch: "ic3.FilterSwitch",
    column: "amCharts4.AmCharts4RegularColumnChart",
    bar: "amCharts4.AmCharts4RegularBarChart",
    line: "amCharts4.AmCharts4RegularLineChart",
    area: "amCharts4.AmCharts4RegularAreaChart",
    stackedColumn: "amCharts4.AmCharts4StackedColumnChart",
    stackedBar: "amCharts4.AmCharts4StackedBarChart",
    stackedArea: "amCharts4.AmCharts4StackedAreaChart",
    combo: "amCharts4.AmCharts4ComboChart",
    donut: "amCharts4.AmCharts4DonutChart",
    treemap: "amCharts4.AmCharts4TreeMap",
    scatter: "amCharts4.AmCharts4ScatterPlot",
    bubble: "amCharts4.AmCharts4BubbleChart",
    gantt: "amCharts4.AmCharts4GanttChart",
    divergentBar: "amCharts4.AmCharts4DivergentBarChart",
    range: "amCharts4.AmCharts4RangeChart",
    histogram: "amCharts4.AmCharts4Histogram",
    sankey: "amCharts4.AmCharts4SankeyDiagram",
    gauge: "amCharts4.AmCharts4GaugeChart",
    table: "ic3.Table",
    pivotTable: "ic3.PivotTable",
    kpi: "ic3.KpiCard",
    kpiBox: "ic3.KpiBox",
    text: "ic3.MarkdownText",
    geoMap: "amCharts4.AmCharts4GeoMap",
    googleMarker: "ic3.GoogleMarker",
    googleHeatMap: "ic3.GoogleHeatMap",
    repetition: "ic3.RepetitionWidget",
    datePicker: "ic3.DatePicker",
    input: "ic3.Input",
    image: "ic3.Image",
    embeddedReport: "ic3.EmbeddedReport",
    printButton: "ic3.PrintButton",
    filterPanel: "ic3.FilterPanel",
    singlePanelFilter: "ic3.SinglePanelFilter",
    chatbot: "ic3.ChatbotWidget",
};

const FILTER = {
    type: TYPES.filter, title: "Continent", colSpan: 24, height: 100, selection: "multiple", publishes: "continent",
    mdx: "SELECT [Geography].[Geography].[Continent].Members ON 0 FROM [Sales]",
};

const CHART = {
    type: TYPES.column, title: "Amount by Country", colSpan: 12, height: 400, publishes: "country", filteredBy: ["continent"],
    mdx: `SELECT [Measures].[Amount] ON "value", NON EMPTY [Geography].[Geography].[Country].Members ON "axis" FROM [Sales]`,
};

const CHART_WITH_GROUP = {
    type: TYPES.column, title: "Amount by Country and Category", colSpan: 24, height: 400, filteredBy: ["continent"],
    mdx: `SELECT [Measures].[Amount] ON "value", NON EMPTY [Geography].[Geography].[Country].Members ON "axis", [Product].[Category].[Category].Members ON "group" FROM [Sales]`,
};

const TABLE = {
    type: TYPES.table, title: "Amount by City", colSpan: 12, height: 400, filteredBy: ["continent", "country"],
    mdx: "SELECT [Measures].[Amount] ON 0, NON EMPTY [Geography].[Geography].[City].Members ON 1 FROM [Sales]",
};

const TEXT = {type: TYPES.text, title: "Introduction", colSpan: 24, height: 80, options: {chart: {"$-markdown": "## Sales\nClick a continent, then a country."}}};

const KPI = {
    type: TYPES.kpi, title: "Total Amount in $", colSpan: 6, height: 150, filteredBy: ["continent"], options: {chart: {titleText: "Total Amount in $$"}},
    mdx: `SELECT { [Measures].[Amount] } ON "value" FROM [Sales]`,
};

const KPI_WITH_TARGET = {
    type: TYPES.kpi, title: "Amount vs. Target", colSpan: 18, height: 150, filteredBy: ["continent"], options: {chart: {titleText: "Amount vs. Target"}},
    mdx: `WITH MEMBER [Measures].[Target] AS 1000000 MEMBER [Measures].[History] AS Vector( [Time].[Time].[Month].Members, [Measures].[Amount] ) SELECT { [Measures].[Amount], [Measures].[Target], [Measures].[History] } ON "value,target,data" FROM [Sales]`,
};

const LINE = {
    type: TYPES.line, title: "Amount by Month", colSpan: 24, height: 350, filteredBy: ["continent"],
    mdx: `SELECT [Measures].[Amount] ON "value", NON EMPTY [Time].[Time].[Month].Members ON "axis" FROM [Sales]`,
};

const BAR = {
    type: TYPES.bar, title: "Amount by Category", colSpan: 12, height: 400, publishes: "category", filteredBy: ["continent"],
    mdx: `SELECT [Measures].[Amount] ON "value", NON EMPTY [Product].[Category].[Category].Members ON "axis" FROM [Sales]`,
};

const ALL_TYPES = [TEXT, FILTER, KPI, KPI_WITH_TARGET, LINE, CHART, BAR, CHART_WITH_GROUP, {...TABLE, colSpan: 24, filteredBy: ["continent", "country", "category"]}];

/**
 * The same ones made w/ the query wizard : sets, functions and calculated measures.
 */
const AMOUNT = "[Measures].[Amount]";
const SHARE = {measure: "Share", expression: "DivN( [Measures].[Amount], ( [Measures].[Amount], [Geography].[Geography].defaultMember ) )", format: "percent"};

const wizard = (widget: object, query: object, title?: string) => {
    const {mdx, ...rest} = widget as { mdx?: string, type: string, title: string };
    return {...rest, ...(title && {title}), query};
};

const WIZARD_FILTER = wizard(FILTER, {MdxBuilderFilterItems: ["[Geography].[Geography].[Continent]"]});
const WIZARD_CHART = wizard(CHART, {value: [AMOUNT], axis: [{from: "[Geography].[Geography].[Country]", functions: [{id: "TopCount", measure: AMOUNT, count: 5}]}]}, "Top 5 Countries");
const WIZARD_TABLE = wizard(TABLE, {Columns: [AMOUNT, SHARE], Rows: ["[Geography].[Geography].[City]"]});

const WIZARD_ALL_TYPES = [
    TEXT, WIZARD_FILTER,
    wizard(KPI, {value: [AMOUNT]}),
    wizard(KPI_WITH_TARGET, {
        value: [AMOUNT], target: [{measure: "Target", expression: "1000000"}],
        data: [{measure: "History", expression: "Vector( [Time].[Time].[Month].Members, [Measures].[Amount] )"}]
    }),
    wizard(LINE, {value: [AMOUNT], axis: ["[Time].[Time].[Month]"]}),
    WIZARD_CHART,
    wizard(BAR, {value: [AMOUNT], axis: [{from: "[Product].[Category].[Category]", functions: [{id: "SortByMeasure", measure: AMOUNT, sortOrder: "BDESC"}]}]}),
    wizard(CHART_WITH_GROUP, {
        value: [AMOUNT], axis: [{hierarchy: "[Geography].[Geography]", set: "Filter( [Geography].[Geography].[Country].Members, [Measures].[Amount] > 100000 )"}],
        group: ["[Product].[Category].[Category]"]
    }, "Countries over 100'000"),
    {...WIZARD_TABLE, colSpan: 24, filteredBy: ["continent", "country", "category"]},
];

/**
 * The types not being in ALL_TYPES : see reporting_list_widgets.
 */
const COUNTRY = "[Geography].[Geography].[Country]";
const FRANCE = `${COUNTRY}.&[FR]`;
const YEAR = "[Time].[Time].[Year]";
const CATEGORY = "[Product].[Category].[Category]";
const HALF = {measure: "Half", expression: "[Measures].[Amount] / 2"};
const DOUBLE = {measure: "Double", expression: "[Measures].[Amount] * 2"};

const other = (name: string, query: object, more: object = {}) => ({type: TYPES[name], title: name, colSpan: 8, height: 300, filteredBy: ["continent"], query, ...more});
const otherFilter = (name: string, items: string[], more: object = {}) =>
    ({type: TYPES[name], title: name, colSpan: 8, height: 120, selection: "multiple", publishes: name, query: {MdxBuilderFilterItems: items}, ...more});

const OTHER_WIDGETS = [
    TEXT, WIZARD_FILTER,
    otherFilter("filterDropdown", [COUNTRY]), otherFilter("filterLargeDropdown", [COUNTRY]), otherFilter("filterBarcode", [COUNTRY]),
    otherFilter("filterTree", ["[Geography].[Geography].[Continent]", COUNTRY], {height: 300}), otherFilter("filterCheckbox", [CATEGORY]), otherFilter("filterSlider", [YEAR]),
    otherFilter("filterSwitch", ["[Geography].[Geography].[Europe]"], {selection: "single"}),
    ...["area", "stackedArea", "stackedBar", "stackedColumn"].map(name => other(name, {value: [AMOUNT], axis: [YEAR], group: [CATEGORY]}, {publishes: name})),
    other("combo", {line: [HALF], column: [AMOUNT, DOUBLE], axis: [COUNTRY]}, {publishes: "combo"}),
    other("donut", {value: [AMOUNT], category: [CATEGORY]}, {publishes: "donut"}),
    other("treemap", {value: [AMOUNT], level0: [COUNTRY], level1: [CATEGORY]}, {publishes: "treemap"}),
    other("scatter", {valueX: [AMOUNT], valueY: [HALF], axis: [COUNTRY]}, {publishes: "scatter"}),
    other("bubble", {valueX: [AMOUNT], valueY: [HALF], bubbleSize: [DOUBLE], label: [COUNTRY]}, {publishes: "bubble"}),
    other("gantt", {startValue: [{measure: "Start", expression: "[Time].[Time].[Year].Members.Item(0).Key"}], endValue: [{measure: "End", expression: "[Time].[Time].[Year].Members.Item(1).Key"}], axis: [COUNTRY]}, {publishes: "gantt"}),
    other("divergentBar", {leftValue: [AMOUNT], rightValue: [HALF], axis: [COUNTRY]}, {publishes: "divergentBar"}),
    other("range", {current: [AMOUNT], baseline: [HALF], axis: [YEAR]}, {publishes: "range"}),
    other("histogram", {value: [AMOUNT], label: [COUNTRY]}),
    other("sankey", {value: [AMOUNT], nodes: [COUNTRY, CATEGORY]}),
    other("gauge", {value: [AMOUNT]}),
    other("pivotTable", {Columns: [YEAR], Rows: [COUNTRY], "#Measures": [AMOUNT]}, {colSpan: 16}),
    other("kpiBox", {Columns: [AMOUNT], Rows: [CATEGORY]}, {options: {chart: {markdown: "- **$Amount$**\n"}}}),
] as { type: string, title: string, publishes?: string }[];

/**
 * W/ a table filtered by all the events.
 */
const OTHER_TYPES = [
    ...OTHER_WIDGETS,
    {type: TYPES.table, title: "Countries", colSpan: 24, height: 500, filteredBy: OTHER_WIDGETS.flatMap(widget => widget.publishes ?? []), query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
];

/**
 * The types not in the dashboards above : most of them need what the tools cannot set (e.g., an image, a dashboard,
 * the widgets being repeated) or a service (Google, the AI).
 */
const withoutQuery = (name: string, options?: object) => ({type: TYPES[name], title: name, colSpan: 8, height: 300, ...(options && {options: {chart: options}})});

/** A single pixel. */
const IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const REMAINING_TYPES = [
    WIZARD_FILTER,
    other("geoMap", {builderMeasureForColor: [AMOUNT], region: [COUNTRY]}, {publishes: "geoMap"}),
    other("googleMarker", {builderMeasure: [AMOUNT], location: ["[Geography].[Geography].[City]"]}, {publishes: "googleMarker"}),
    other("googleHeatMap", {weight: [AMOUNT], location: ["[Geography].[Geography].[City]"]}),
    {...withoutQuery("repetition"), query: {column: [CATEGORY]}} /* the members w/o any value : the same ones once filtered */,
    {...withoutQuery("datePicker", {label: "Since"}), publishes: "since", mdx: "SELECT [Time].[Time].[Year].Members ON 0 FROM [Sales]"},
    withoutQuery("input", {label: "Your name", placeholder: "e.g., Ada"}),
    withoutQuery("image", {urlToImage: IMAGE}),
    withoutQuery("embeddedReport"),
    withoutQuery("printButton", {caption: "Print it"}),
    {...withoutQuery("filterPanel"), publishes: "filterPanel"},
    {...withoutQuery("singlePanelFilter", {levelId: COUNTRY}), publishes: "singlePanelFilter"},
    withoutQuery("chatbot"),
];

/** The first and the last day : what can be selected; then the initial value, if any. */
const days = (...initial: string[]) => `SELECT { [Time].[Time].[Day].Members.Head(1), [Time].[Time].[Day].Members.Tail(1)${initial.map(day => `, [Time].[Time].[Day].&[${day}]`).join("")} } ON 0 FROM [Sales]`;

/**
 * Each date picker filters the table next to it (the years).
 */
const dateFilter = (name: string, dates: { query: object } | { mdx: string }, options?: object) => [
    {type: TYPES.datePicker, title: name, colSpan: 12, height: 200, publishes: name, ...dates, ...(options && {options: {chart: options}})},
    {
        type: TYPES.table, title: `by ${name}`, colSpan: 12, height: 200, filteredBy: [name],
        mdx: "SELECT [Measures].[Amount] ON 0, NON EMPTY [Time].[Time].[Year].Members ON 1 FROM [Sales]"
    },
];

const level = (name: string) => ({query: {dates: [`[Time].[Time].[${name}]`]}});

const DATE_FILTERS = [
    ...dateFilter("range", level("Day"), {rangePicker: true, initialDate: "1 Jul 2019", initialEndDate: "31 Mar 2020"}),
    ...dateFilter("day", level("Day")),
    ...dateFilter("rangeOfQuery", {mdx: days("2019-07-01", "2020-03-31")} /* not possible w/ the wizard */, {rangePicker: true}),
    ...dateFilter("lastMonth", level("Day"), {rangePicker: true, initialDate: "last -1m", initialEndDate: "last"}),
    ...dateFilter("year", level("Year"), {initialDate: "1 Jan 2019"}),
    ...dateFilter("initialDay", level("Day"), {initialDate: "2 Jan 2018"}),
    ...dateFilter("shortcut", level("Day"), {rangePicker: true, shortcutsEnabled: true, shortcutsAnchorDate: "last", initialDateFrom: "shortcut", initialShortcut: "last_month"}),
];

/** Not a global filter : the last table is not filtered. */
const PANEL_FILTER = [
    {type: TYPES.filterPanel, title: "Filters", colSpan: 24, height: 150, publishes: "panel", options: {chart: {asGlobalFilter: false}}},
    {type: TYPES.table, title: "Filtered", colSpan: 12, height: 400, filteredBy: ["panel"], query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
    {type: TYPES.table, title: "Not filtered", colSpan: 12, height: 400, query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
];

/** The filters of a filter panel, as described to the AI. */
const ONLY_FRANCE = {operator: "IS_ANY_OF", items: [{name: "France", mdxValue: FRANCE}]};
const INITIAL_FILTERS = [
    {id: 1, fieldId: COUNTRY, filter: ONLY_FRANCE},
    {id: 2, fieldId: "[Time].[Time].[Day]", filter: {operator: "BETWEEN", startValue: "2019-07-01T00:00:00", endValue: "2020-03-31T00:00:00"}},
    {id: 3, fieldId: CATEGORY, filter: {operator: "IS_ANY_OF"}} /* shown, w/o any value */,
];

/** Filtering all the widgets w/o any event. */
const GLOBAL_PANEL_FILTER = [
    {type: TYPES.filterPanel, title: "Filters", colSpan: 24, height: 250, options: {chart: {initialFilterConfig: JSON.stringify({items: INITIAL_FILTERS})}}},
    {type: TYPES.table, title: "Countries", colSpan: 12, height: 400, query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
    {type: TYPES.table, title: "Years", colSpan: 12, height: 400, query: {Columns: [AMOUNT], Rows: [YEAR]}},
];

const PANEL_FILTER_OPERATORS = [
    {type: TYPES.filterPanel, title: "Filters", colSpan: 24, height: 150, options: {chart: {allowedOperatorsConfig: ["IS_ANY_OF", "IS_NONE_OF"], customFilterConfig: JSON.stringify([COUNTRY])}}},
    {type: TYPES.table, title: "Countries", colSpan: 24, height: 400, query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
];

/** The last table is not filtered. */
const SINGLE_PANEL_FILTER = [
    {
        type: TYPES.singlePanelFilter, title: "Country", colSpan: 24, height: 150, publishes: "single",
        options: {chart: {levelId: COUNTRY, initialFilterConfig: JSON.stringify({id: 0, fieldId: COUNTRY, filter: ONLY_FRANCE})}}
    },
    {type: TYPES.table, title: "Filtered", colSpan: 12, height: 400, filteredBy: ["single"], query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
    {type: TYPES.table, title: "Not filtered", colSpan: 12, height: 400, query: {Columns: [AMOUNT], Rows: [COUNTRY]}},
];

/** The page of the layout "Statos A4 Layout" : see reporting_list_themes. */
export const A4 = {width: 719, height: 1048};

const onPage = ({colSpan, height, ...widget}: { colSpan: number, height: number }, page: number, top: number, rectangleHeight: number) =>
    ({...widget, page, rectangle: {top, left: 0, width: A4.width, height: rectangleHeight}});

const DASHBOARD_TO_PRINT = [onPage(FILTER, 0, 0, 100), onPage(CHART, 0, 110, 400), onPage(TABLE, 1, 0, A4.height)];

const OPTIONS = [
    {...CHART_WITH_GROUP, filteredBy: undefined, options: {chart: {legendEnabled: true, legendPosition: "left_top", yAxisTitleText: "Sales in USD"}}},
    {...TABLE, filteredBy: undefined, options: {chart: {footer: true, footerPagination: true, pageSize: 25}}},
];

/**
 * By name : the arguments of reporting_create_dashboard (w/o its path).
 */
export const MCP_DASHBOARDS: Record<string, object> = Object.fromEntries(Object.entries({
    "all types": {widgets: ALL_TYPES},
    "all types, query wizard": {widgets: WIZARD_ALL_TYPES},
    "the other types": {widgets: OTHER_TYPES},
    "the remaining types": {widgets: REMAINING_TYPES},
    "date filters": {widgets: DATE_FILTERS},
    "filter panel": {widgets: PANEL_FILTER},
    "global filter panel": {widgets: GLOBAL_PANEL_FILTER},
    "filter panel operators": {widgets: PANEL_FILTER_OPERATORS},
    "single panel filter": {widgets: SINGLE_PANEL_FILTER},
    "dashboard to print (A4)": {widgets: DASHBOARD_TO_PRINT, theme: "ic3-statos", layout: "Statos A4 Layout"},
    "options": {widgets: OPTIONS},
}).map(([name, dashboard]) => [name, {schema_name: SCHEMA, cube_name: CUBE, ...dashboard}]));
