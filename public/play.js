
const answers = document.getElementById("answers").value.split(",");
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const AKEYCODE = 65;
const ZKEYCODE = 90;
const BACKSPACEKEYCODE = 8;
const DELETEKEYCODE = 46;
const TABKEYCODE = 9;
const PHONEKEYCODE = 229;

for (let r = 0; r < answers.length; r++) {
    for (let c = 0; c < answers[r].length; c++) {
        if (answers[r].charAt(c) !== "-") {
            const square = document.getElementById(`square-${r}-${c}`);
            square.addEventListener("keydown", keyPressed);
            square.addEventListener("change", updateProgress);
        }
    }
}
updateProgress();

function keyPressed(event) {
    const square = event.target;

    if (event.keyCode >= AKEYCODE && event.keyCode <= ZKEYCODE) {
        square.value = letters.charAt(event.keyCode - AKEYCODE);
        event.preventDefault();
    } else if (event.keyCode === BACKSPACEKEYCODE || event.keyCode === DELETEKEYCODE) {
        square.value = "";
        event.preventDefault();
    } else if (event.keyCode !== TABKEYCODE && event.keyCode !== PHONEKEYCODE) {
        event.preventDefault();
    }
    updateProgress();
}

function updateProgress() {
    let correct = 0;
    let total = 0;

    for (let r = 0; r < answers.length; r++) {
        for (let c = 0; c < answers[r].length; c++) {
            const answer = answers[r].charAt(c);
            if (answer !== "-") {
                total++;
                if (document.getElementById(`square-${r}-${c}`).value.toUpperCase() === answer) {
                    correct++;
                }
            }
        }
    }

    const percent = Math.floor(correct * 100 / total);
    document.getElementById("progressText").textContent = percent + "%";

    if (correct === total) {
        document.getElementById("solvedMessage").textContent = "Solved! Every square is correct.";
    } else {
        document.getElementById("solvedMessage").textContent = "";
    }
}
