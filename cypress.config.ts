import {defineConfig} from "cypress";
import {mcpCall} from "./cypress/scripts/mcpCall";
import {readPdf} from "./cypress/scripts/readPdf";

const dotenvJSON = require("dotenv-json");
dotenvJSON({path: "cypress.env.json"});

export default defineConfig({

    e2e: {

        reporter: 'Spec',

        baseUrl: process.env.baseUrl,

        supportFile: "cypress/support/e2e.ts",

        specPattern: [
            "cypress/**/*.spec.ts"
        ],

        viewportWidth: 1600,
        viewportHeight: 1200,

        video: false,

        setupNodeEvents(on, config) {
            on('task', {mcpCall, readPdf})
            require('cypress-failed-log/on')(on)
        },

        numTestsKeptInMemory: 2
    }
})