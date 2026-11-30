import {assertButtonsSelection} from "./FilterUtils";

describe("Filters/Buttons Custom Event Value", () => {

    beforeEach(() => {
        cy.login();
        cy.openViewerTestReport("Filters/Buttons Custom Event Value", true, false);
        cy.waitForQueryCount(4);
    });

    it("ww0: Buttons - custom click events - no selection", () => {

        const availableButtons = ["Business", "Consumer"];

        const widgetId = "ww0";
        const eventWidgetId = "ww1";

        // Starting wo/ selection
        assertButtonsSelection(widgetId, eventWidgetId, availableButtons, [], null);

        // Selecting Business
        cy.selectButton(widgetId, "Business");
        assertButtonsSelection(widgetId, eventWidgetId, availableButtons, [], "event caption 0", "event value 0");

        // Selecting Consumer
        cy.selectButton(widgetId, "Consumer");
        assertButtonsSelection(widgetId, eventWidgetId, availableButtons, [], "event caption 1", "event value 1");
    });

    it("ww2: Buttons - Custom selection mdx value", () => {

        const availableButtons = ["Business", "Consumer"];

        const widgetId = "ww2";
        const eventWidgetId = "ww3";

        // Selecting Business
        cy.selectButton(widgetId, "Business");
        assertButtonsSelection(widgetId, eventWidgetId, availableButtons, ["Business"], "Business", "Business event MDX");

        // Selecting Consumer
        cy.selectButton(widgetId, "Consumer");
        assertButtonsSelection(widgetId, eventWidgetId, availableButtons, ["Consumer"], "Consumer", "Consumer event MDX");

    });

    it.skip("ww4: Buttons - custom click event - select all widget action", () => {

        // ww4 : a "Set All" button firing its custom event "set all" (e.g., the v7 "set all" buttons);
        // ww5 (multiple selection) and ww6 (single selection) : widget action "set all" -> "selectAll".

        cy.assertButtonsSelected("ww5");
        cy.assertButtonsSelected("ww6");

        cy.selectButton("ww4", "Set All");

        // Multiple selection : all the items
        cy.assertButtonsSelected("ww5", ["Business", "Consumer"]);

        // Single selection : the first item
        cy.assertButtonSelected("ww6", "Business");
        cy.assertButtonNotSelected("ww6", "Consumer");

    });

});
