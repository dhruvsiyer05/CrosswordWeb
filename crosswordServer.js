"use strict";

const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "credentials/.env"),
    quiet: true
});
const express = require("express");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const puzzleRoutes = require("./routes/puzzleRoutes");
const app = express();

const portNumber = process.env.PORT || 5000;

app.set("views", path.resolve(__dirname, "templates"));
app.set("view engine", "ejs");
app.use(express.static(path.resolve(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cookieParser());

app.get("/", (request, response) => {
    response.redirect("/puzzles");
});

app.use("/puzzles", puzzleRoutes);

app.listen(portNumber);
process.stdout.write(`Web server started and running at http://localhost:${portNumber}\n`);

mongoose.connect(process.env.MONGO_CONNECTION_STRING);

const prompt = "Type stop to shutdown the server: ";
process.stdout.write(prompt);
process.stdin.setEncoding("utf8");
process.stdin.on("readable", function () {
    const dataInput = process.stdin.read();
    if (dataInput !== null) {
        const command = dataInput.trim();
        if (command === "stop") {
            process.stdout.write("Shutting down the server\n");
            process.exit(0);
        } else {
            process.stdout.write(`Invalid command: ${command}\n`);
        }
        process.stdout.write(prompt);
        process.stdin.resume();
    }
});
