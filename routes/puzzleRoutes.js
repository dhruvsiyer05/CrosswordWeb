"use strict";

const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const maxGridSize = 15;

const puzzleSchema = new mongoose.Schema({
    name: { type: String, required: true },
    rows: { type: Number, required: true },
    cols: { type: Number, required: true },
    words: { type: Array, required: true }
});

const Puzzle = mongoose.model("Puzzle", puzzleSchema);

const createdCookie = "createdPuzzle";

class Crossword {
    #rows;
    #cols;
    #words;
    #grid;
    #numbers;

    constructor(rows, cols, words) {
        this.#rows = rows;
        this.#cols = cols;
        this.#words = words;
        this.#grid = this.#buildGrid();
        this.#numbers = this.#numberSquares();
    }

    toTable() {
        let table = `<table id="crossword">`;
        for (let r = 0; r < this.#rows; r++) {
            table += "<tr>";
            for (let c = 0; c < this.#cols; c++) {
                const number = this.#numbers[r + "," + c];
                if (this.#grid[r][c] === "-") {
                    table += `<td class="black"></td>`;
                } else {
                    table += "<td>";
                    if (number) {
                        table += `<span class="number">${number}</span>`;
                    }
                    table += `<input type="text" maxlength="1" id="square-${r}-${c}">`;
                    table += "</td>";
                }
            }
            table += "</tr>";
        }
        return table + "</table>";
    }

    toAnswers() {
        return this.#grid.map(row => row.join("")).join(",");
    }

    toCluesList() {
        return this.#cluesFor("RIGHT", "Across") + this.#cluesFor("DOWN", "Down");
    }

    #cluesFor(direction, heading) {
        const clues = this.#words
            .filter(word => word.direction === direction)
            .map(word => ({ number: this.#numbers[word.row + "," + word.col], word: word }))
            .sort((a, b) => a.number - b.number);
        if (clues.length === 0) {
            return "";
        }
        const items = clues
            .map(clue => `<li><strong>${clue.number}.</strong> ${escapeHtml(clue.word.clue)} (${clue.word.word.length})</li>`)
            .join("");
        return `<div><h3>${heading}</h3><ul>${items}</ul></div>`;
    }

    #buildGrid() {
        const grid = [];
        for (let r = 0; r < this.#rows; r++) {
            const row = [];
            for (let c = 0; c < this.#cols; c++) {
                row.push("-");
            }
            grid.push(row);
        }
        for (const placed of this.#words) {
            for (let i = 0; i < placed.word.length; i++) {
                if (placed.direction === "DOWN") {
                    grid[placed.row + i][placed.col] = placed.word.charAt(i);
                } else {
                    grid[placed.row][placed.col + i] = placed.word.charAt(i);
                }
            }
        }
        return grid;
    }

    #numberSquares() {
        const numbers = {};
        let next = 1;
        for (let r = 0; r < this.#rows; r++) {
            for (let c = 0; c < this.#cols; c++) {
                if (this.#words.filter(word => word.row === r && word.col === c).length > 0) {
                    numbers[r + "," + c] = next;
                    next++;
                }
            }
        }
        return numbers;
    }
}

function escapeHtml(text) {
    return String(text)
        .split("&").join("&amp;")
        .split("<").join("&lt;")
        .split(">").join("&gt;")
        .split("\"").join("&quot;");
}

async function findCreatedPuzzle(request) {
    const id = request.cookies[createdCookie];
    if (!id) {
        return null;
    }
    return Puzzle.findOne({ _id: id });
}

async function renderSelect(request, response, searchName, searchMessage) {
    let yourPuzzle = "";
    const created = await findCreatedPuzzle(request);
    if (created) {
        yourPuzzle = `<p>Your puzzle: <a href="/puzzles/${created._id}">${escapeHtml(created.name)}</a></p>`;
    }

    response.render("selectPuzzle", { searchName, searchMessage, yourPuzzle });
}

function renderCreate(response, name, rows, cols, words, errorMessage) {
    response.render("createPuzzle", {
        maxSize: maxGridSize,
        name: name,
        rows: rows,
        cols: cols,
        wordsJson: JSON.stringify(words),
        errorMessage: errorMessage
    });
}

router.get("/", async (request, response) => {
    await renderSelect(request, response, "", "");
});

router.get("/find", async (request, response) => {
    const name = String(request.query.name || "").trim();

    const puzzle = await Puzzle.findOne({ name: name });
    if (!puzzle) {
        response.status(404);
        await renderSelect(request, response, name, "No puzzle found with that name.");
    } else {
        response.redirect(`/puzzles/${puzzle._id}`);
    }
});

router.get("/create", (request, response) => {
    renderCreate(response, "", "", "", [], "");
});

router.post("/create", async (request, response) => {
    const name = String(request.body.name || "").trim();
    const rows = Number(request.body.rows);
    const cols = Number(request.body.cols);
    const words = JSON.parse(request.body.words);
    const action = request.body.action;

    if (action === "cancel") {
        renderCreate(response, name, rows, cols, words, "");
        return;
    }

    const previous = await findCreatedPuzzle(request);
    const sameName = await Puzzle.findOne({ name: name });
    if (sameName && !(previous && previous.name === name)) {
        renderCreate(response, name, rows, cols, words, "A puzzle with that name already exists");
        return;
    }

    if (previous && action !== "overwrite") {
        response.render("confirmOverwrite", {
            existingName: previous.name,
            name: name,
            rows: rows,
            cols: cols,
            wordsJson: JSON.stringify(words)
        });
        return;
    }

    if (previous) {
        await Puzzle.deleteOne({ _id: previous._id });
    }
    const puzzle = await Puzzle.create({ name: name, rows: rows, cols: cols, words: words });
    response.cookie(createdCookie, String(puzzle._id), { httpOnly: true });

    response.render("puzzleSaved", { id: puzzle._id, name: puzzle.name });
});

router.get("/:id", async (request, response) => {
    const puzzle = await Puzzle.findOne({ _id: request.params.id });

    const crossword = new Crossword(puzzle.rows, puzzle.cols, puzzle.words);
    response.render("playPuzzle", {
        name: puzzle.name,
        crosswordTable: crossword.toTable(),
        cluesList: crossword.toCluesList(),
        answers: crossword.toAnswers()
    });
});

module.exports = router;
