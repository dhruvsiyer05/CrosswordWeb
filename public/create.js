const maxGridSize = 15;

let gridRows = 0;
let gridCols = 0;
let placedWords = [];
let editingWord = null;

document.getElementById("setGridButton").addEventListener("click", setGridSize);
document.getElementById("addWordButton").addEventListener("click", addWord);
document.getElementById("createForm").addEventListener("submit", validateForm);

startPage();

function startPage() {
    const rows = Number(document.getElementById("rowsInput").value);
    const cols = Number(document.getElementById("colsInput").value);
    if (checkGridSize(rows, cols) === "") {
        gridRows = rows;
        gridCols = cols;
        placedWords = JSON.parse(document.getElementById("words").value);
    }
    refresh();
}

function checkGridSize(rows, cols) {
    if (rows % 1 !== 0 || cols % 1 !== 0 || rows < 1 || cols < 1 || rows > maxGridSize || cols > maxGridSize) {
        return `Enter valid grid dimensions (1-${maxGridSize}) x (1-${maxGridSize})`;
    }
    return "";
}

function setGridSize() {
    const rows = Number(document.getElementById("rowsInput").value);
    const cols = Number(document.getElementById("colsInput").value);
    const error = checkGridSize(rows, cols);

    if (error !== "") {
        alert(error);
        return;
    }
    if (placedWords.length > 0 && !confirm("Changing the grid size removes all placed words. Continue?")) {
        document.getElementById("rowsInput").value = gridRows;
        document.getElementById("colsInput").value = gridCols;
        return;
    }
    gridRows = rows;
    gridCols = cols;
    placedWords = [];
    editingWord = null;
    clearWordForm();
    refresh();
}

function refresh() {
    showGridPreview();
    showWordList();
}

function showGridPreview() {
    if (gridRows === 0) {
        document.getElementById("gridArea").innerHTML = "<p><em>Set a grid size first</em></p>";
        return;
    }

    const grid = buildGrid(gridRows, gridCols, placedWords);
    const numbers = numberSquares(gridRows, gridCols, placedWords);
    let table = `<table id="preview">`;

    for (let r = 0; r < gridRows; r++) {
        table += "<tr>";
        for (let c = 0; c < gridCols; c++) {
            const number = numbers[r + "," + c];
            if (grid[r][c] === "-") {
                table += `<td class="black" onclick="squareClicked(${r}, ${c})" title="Row ${r + 1}, Col ${c + 1}"></td>`;
            } else {
                table += `<td onclick="squareClicked(${r}, ${c})" title="Row ${r + 1}, Col ${c + 1}">`;
                if (number) {
                    table += `<span class="number">${number}</span>`;
                }
                table += `${grid[r][c]}</td>`;
            }
        }
        table += "</tr>";
    }
    document.getElementById("gridArea").innerHTML = table + "</table>";
}

function squareClicked(row, col) {
    document.getElementById("rowInput").value = row + 1;
    document.getElementById("colInput").value = col + 1;
}

function showWordList() {
    const list = document.getElementById("wordList");

    if (placedWords.length === 0) {
        list.innerHTML = "<p><em>No words placed yet</em></p>";
        return;
    }

    let rows = "<tr><th>Word</th><th>Clue</th><th>Start</th><th>Direction</th><th></th></tr>";
    for (let i = 0; i < placedWords.length; i++) {
        const placed = placedWords[i];
        const directionName = placed.direction === "RIGHT" ? "Across" : "Down";
        rows += `<tr>
            <td>${placed.word}</td>
            <td>${escapeHtml(placed.clue)}</td>
            <td>(${placed.row + 1},${placed.col + 1})</td>
            <td>${directionName}</td>
            <td>
                <input type="button" value="Edit" onclick="editWord(${i})" />
                <input type="button" value="Remove" onclick="removeWord(${i})" />
            </td>
        </tr>`;
    }
    list.innerHTML = `<table>${rows}</table>`;
}

function escapeHtml(text) {
    return String(text)
        .split("&").join("&amp;")
        .split("<").join("&lt;")
        .split(">").join("&gt;")
        .split("\"").join("&quot;");
}

function readWordForm() {
    return {
        word: document.getElementById("wordInput").value.trim().toUpperCase(),
        clue: document.getElementById("clueInput").value.trim(),
        row: (parseInt(document.getElementById("rowInput").value) || 0) - 1,
        col: (parseInt(document.getElementById("colInput").value) || 0) - 1,
        direction: document.getElementById("directionInput").value
    };
}

function addWord() {
    const newWord = readWordForm();
    const error = checkPlacement(newWord, placedWords, gridRows, gridCols);

    if (error !== "") {
        setStatus(error, "error");
        return;
    }

    if (editingWord !== null) {
        placedWords.splice(editingWord.index, 0, newWord);
        editingWord = null;
    } else {
        placedWords.push(newWord);
    }
    clearWordForm();
    refresh();
}

function editWord(index) {
    if (editingWord !== null) {
        cancelEdit();
    }
    const placed = placedWords[index];
    document.getElementById("wordInput").value = placed.word;
    document.getElementById("clueInput").value = placed.clue;
    document.getElementById("rowInput").value = placed.row + 1;
    document.getElementById("colInput").value = placed.col + 1;
    document.getElementById("directionInput").value = placed.direction;

    placedWords.splice(index, 1);
    editingWord = { word: placed, index: index };
    refresh();

    document.getElementById("addWordButton").value = "Save Word";
    setStatus(`Editing "${placed.word}" - adjust and press Save Word`, "success");
}

function cancelEdit() {
    placedWords.splice(editingWord.index, 0, editingWord.word);
    editingWord = null;
    clearWordForm();
    refresh();
}

function removeWord(index) {
    placedWords.splice(index, 1);
    refresh();
}

function clearWordForm() {
    document.getElementById("wordInput").value = "";
    document.getElementById("clueInput").value = "";
    document.getElementById("rowInput").value = "";
    document.getElementById("colInput").value = "";
    document.getElementById("addWordButton").value = "Add Word";
    setStatus("", "error");
}

function setStatus(message, type) {
    const status = document.getElementById("wordStatus");
    status.textContent = message;
    status.className = type;
}

function validateForm(event) {
    let errors = "";

    if (editingWord !== null) {
        errors += "Finish editing the word first (Save Word) \n";
    }
    if (document.getElementById("name").value.trim() === "") {
        errors += "Please enter a puzzle name \n";
    }
    if (placedWords.length === 0) {
        errors += "Add at least one word before saving \n";
    }

    if (errors !== "") {
        alert(errors);
        event.preventDefault();
    } else if (!confirm("Do you want to save this crossword?")) {
        event.preventDefault();
    } else {
        document.getElementById("rowsInput").value = gridRows;
        document.getElementById("colsInput").value = gridCols;
        document.getElementById("words").value = JSON.stringify(placedWords);
    }
}

function isAllLetters(str) {
    for (let i = 0; i < str.length; i++) {
        const ch = str.charAt(i);
        if (ch < "A" || ch > "Z") {
            return false;
        }
    }
    return true;
}

function rowStep(direction) {
    return direction === "DOWN" ? 1 : 0;
}

function colStep(direction) {
    return direction === "RIGHT" ? 1 : 0;
}

function inGrid(row, col, rows, cols) {
    return row >= 0 && row < rows && col >= 0 && col < cols;
}

function checkPlacement(newWord, placedWords, rows, cols) {
    const word = newWord.word;
    const startRow = newWord.row;
    const startCol = newWord.col;
    const direction = newWord.direction;

    if (word === "") {
        return "Word cannot be empty";
    }
    if (!isAllLetters(word)) {
        return "Word can only contain letters A-Z";
    }
    if (newWord.clue === "") {
        return "Clue cannot be empty";
    }
    if (!inGrid(startRow, startCol, rows, cols)) {
        return `Start (${startRow + 1},${startCol + 1}) is outside the grid`;
    }

    const dr = rowStep(direction);
    const dc = colStep(direction);
    const isAcross = dr === 0;
    const endRow = startRow + dr * (word.length - 1);
    const endCol = startCol + dc * (word.length - 1);

    if (!inGrid(endRow, endCol, rows, cols)) {
        return `"${word}" runs outside the grid going ${direction} from (${startRow + 1},${startCol + 1})`;
    }

    const letters = [];
    const acrossOwner = [];
    const downOwner = [];
    for (let r = 0; r < rows; r++) {
        letters.push([]);
        acrossOwner.push([]);
        downOwner.push([]);
        for (let c = 0; c < cols; c++) {
            letters[r].push("");
            acrossOwner[r].push(-1);
            downOwner[r].push(-1);
        }
    }
    for (let i = 0; i < placedWords.length; i++) {
        const placed = placedWords[i];
        for (let j = 0; j < placed.word.length; j++) {
            const r = placed.row + rowStep(placed.direction) * j;
            const c = placed.col + colStep(placed.direction) * j;
            letters[r][c] = placed.word.charAt(j);
            if (placed.direction === "RIGHT") {
                acrossOwner[r][c] = i;
            } else {
                downOwner[r][c] = i;
            }
        }
    }

    if (inGrid(startRow - dr, startCol - dc, rows, cols) && letters[startRow - dr][startCol - dc] !== "") {
        return "There must be a gap before the start of the word";
    }
    if (inGrid(endRow + dr, endCol + dc, rows, cols) && letters[endRow + dr][endCol + dc] !== "") {
        return "There must be a gap after the end of the word";
    }

    for (let i = 0; i < word.length; i++) {
        const r = startRow + dr * i;
        const c = startCol + dc * i;
        const existing = letters[r][c];

        if (existing === "") {
            if (!isAcross) {
                if ((c - 1 >= 0 && acrossOwner[r][c - 1] !== -1) ||
                    (c + 1 < cols && acrossOwner[r][c + 1] !== -1)) {
                    return `Word is adjacent to an across word at (${r + 1},${c + 1})`;
                }
            } else {
                if ((r - 1 >= 0 && downOwner[r - 1][c] !== -1) ||
                    (r + 1 < rows && downOwner[r + 1][c] !== -1)) {
                    return `Word is adjacent to a down word at (${r + 1},${c + 1})`;
                }
            }
        } else {
            if (existing !== word.charAt(i)) {
                return `Letter conflict at (${r + 1},${c + 1}): existing '${existing}' vs '${word.charAt(i)}'`;
            }
            if (isAcross && acrossOwner[r][c] !== -1) {
                return `Cell (${r + 1},${c + 1}) already used by another across word`;
            }
            if (!isAcross && downOwner[r][c] !== -1) {
                return `Cell (${r + 1},${c + 1}) already used by another down word`;
            }
        }
    }

    return "";
}

function buildGrid(rows, cols, words) {
    const grid = [];
    for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
            row.push("-");
        }
        grid.push(row);
    }
    for (const placed of words) {
        for (let i = 0; i < placed.word.length; i++) {
            grid[placed.row + rowStep(placed.direction) * i][placed.col + colStep(placed.direction) * i] = placed.word.charAt(i);
        }
    }
    return grid;
}

function numberSquares(rows, cols, words) {
    const numbers = {};
    let next = 1;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (words.filter(word => word.row === r && word.col === c).length > 0) {
                numbers[r + "," + c] = next;
                next++;
            }
        }
    }
    return numbers;
}

document.getElementById("getClueButton").addEventListener("click", async function () {
    const word = document.getElementById("wordInput").value.trim().toLowerCase();
    const clueinp = document.getElementById("clueInput");
    const status = document.getElementById("wordStatus");
    if (word === "") {
        status.textContent = "Please enter a word!";
        return;}
    try {
        const resp = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + word);
        if (!resp.ok) {
            status.textContent = "The word was not found.";
            return;}
        const data = await resp.json();
        const definition = data[0].meanings[0].definitions[0].definition;
        clueinp.value = definition.substring(0, 200);
        status.textContent = "";
    } catch(error) {
        status.textContent = "The definition could not be gotten.";
    }});