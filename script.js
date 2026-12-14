// Platno i 2D kontekst za crtanje.
let board;
let context;

// Od sredine do ruba palica prijeđe 25 koraka po 14 px.
let player;
let playerWidth = 100;
let playerHeight = 12;
let playerVelocityX = 14;

// Jednaki iznosi komponenata brzine daju početni kut od 45°.
let ball;
let ballWidth = 10;
let ballHeight = 10;
const ballVelocityX = 3;
const ballVelocityY = -3;

// Mreža od 50 cigli. Svaki redak ima svoju boju.
let blockArray = []
const BLOCK_WIDTH = 48;
const BLOCK_HEIGHT = 20;
const BLOCK_ROWS = 5;
const BLOCK_COLUMNS = 10;
const BLOCK_HORIZONTAL_GAP = 30
const BLOCK_VERTICAL_GAP = 15
const BLOCK_START_Y = 60
const BLOCK_COLORS = ["rgb(153, 51, 0)", "rgb(255, 0, 0)", "rgb(255, 153, 204)", "rgb(0, 255, 0)", "rgb(255, 255, 153)"]

// Pogodak u kut cigle ubrzava lopticu za 10 %.
const CORNER_SPEED_MULTIPLIER = 1.10;

// Stanje igre, bodovi u partiji i najbolji rezultat.
let gameState = "Start";

let score = 0;
let highScore;

// Tolerancija pri usporedbi vremena dodira u kutu.
const EPSILON = 0.000001;


// Nakon učitavanja dohvaćamo platno i pripremamo prvu partiju.
window.onload = function () {
    board = document.getElementById("board");
    context = board.getContext("2d");

    resetGame();

    // Ako rekord još nije spremljen, Number(null) vraća 0.
    highScore = Number(localStorage.getItem("highScore"));

    // Pokrećemo animacijsku petlju i povezujemo tipkovnicu s igrom.
    requestAnimationFrame(update);
    document.addEventListener("keydown", handleKeyDown);
}

// Ažurira i crta jedan kadar igre.
function update() {
    // Sljedeći kadar zakazujemo prije mogućeg izlaska iz funkcije.
    requestAnimationFrame(update);

    //// Brišemo prethodni kadar kako objekti ne bi ostavljali trag pri kretanju.
    context.clearRect(0, 0, board.width, board.height);

    if (gameState === 'Start') {
        // Do pritiska razmaknice prikazujemo samo početni zaslon.
        drawStartScreen();
        return;
    }

    else if (gameState === 'Playing') {

        // Položaj prije pomaka otkriva s koje je strane loptica prišla objektu.
        const previousX = ball.x;
        const previousY = ball.y;
        ball.x += ball.velocityX;
        ball.y += ball.velocityY;

        // Na bočnom rubu vraćamo lopticu u platno i mijenjamo smjer po osi x.
        if (ball.x + ball.width >= board.width) {
            ball.x = board.width - ball.width;
            ball.velocityX = -ball.velocityX;
        }
        else if (ball.x <= 0) {
            ball.x = 0;
            ball.velocityX = - ball.velocityX;
        }
        // U kutu loptica može istodobno pogoditi gornji i bočni rub.
        if (ball.y <= 0) {
            ball.y = 0;
            ball.velocityY = -ball.velocityY;
        }
        if (ball.y >= board.height) {
            gameState = "GameOver";

        }

        // Palica odbija lopticu bez dodjele boda.
        resolveCollision(player, ball, previousX, previousY);

        // Sudar provjeravamo samo za cigle koje još nisu razbijene.
        for (let i = 0; i < blockArray.length; i++) {
            const block = blockArray[i];
            if (!block.broken) {
                const collisionType = resolveCollision(block, ball, previousX, previousY);
                if (collisionType !== "none") {
                    score += 1;
                    if (score > highScore) {
                        highScore = score;
                        // Novi rekord odmah spremamo za sljedeću partiju.
                        localStorage.setItem("highScore", highScore);
                    }
                    block.broken = true;

                    if (collisionType === "corner") {
                        ball.velocityX *= CORNER_SPEED_MULTIPLIER;
                        ball.velocityY *= CORNER_SPEED_MULTIPLIER;
                    }
                    // Jedan bod po cigli znači da je za pobjedu potrebno srušiti sve cigle.
                    if (score === blockArray.length) {
                        gameState = 'Win';
                    }
                    // Prekidamo petlju da isti pomak ne donese dva boda.
                    break;
                }

            }
        }
    }

    // Nakon sudara crtamo palicu, lopticu i preostale cigle.
    drawGameObjects();

    // Bodove ispisujemo gore lijevo, a rekord gore desno.
    context.fillStyle = "white";
    context.font = "bold 18px Verdana";
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillText("Score: " + score, 20, 20)

    context.textAlign = "right";
    context.fillText("High score: " + highScore, board.width - 100, 20);

    // Završnu poruku crtamo preko svih objekata.
    if (gameState === "GameOver") {
        drawScreen("GAME OVER");
    }

    else if (gameState === "Win") {
        drawScreen("YOU WIN");
    }

}

// Obrađuje razmaknicu za početak igre i strelice za pomicanje palice.
function handleKeyDown(e) {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "Space") {
        // Sprječavamo pomicanje stranice tijekom igre.
        e.preventDefault();
    }

    // Novu partiju pokreće samo novi pritisak razmaknice.
    if ((gameState === "Start" || gameState === "GameOver" || gameState === "Win") && e.code === "Space" && !e.repeat) {
        if (gameState === "GameOver" || gameState === "Win") {
            resetGame();
        }
        // Nasumično biramo početni smjer ulijevo ili udesno.
        const randNum = Math.random()
        ball.velocityX = randNum < 0.5
            ? -ballVelocityX
            : ballVelocityX;
        gameState = "Playing";
    }

    else if (gameState === "Playing") {
        if (e.code === "ArrowLeft" && player.x > 0) {
            player.x -= player.velocityX;
        }
        else if (e.code === "ArrowRight" && player.x + player.width < board.width) {
            player.x += player.velocityX;
        }
    }
}

// Pravokutnici su u dodiru ako se njihovi rasponi sijeku na obje osi.
function detectCollision(a, b) {
    return a.x <= b.x + b.width &&
        a.x + a.width >= b.x &&
        a.y <= b.y + b.height &&
        a.y + a.height >= b.y;
}

// Za udar odozgo provjeravamo prethodni donji rub loptice.
function topCollision(block, ball, previousY) {
    return detectCollision(block, ball) && previousY + ball.height <= block.y;
}

// Za udar odozdo provjeravamo prethodni gornji rub loptice.
function bottomCollision(block, ball, previousY) {
    return detectCollision(block, ball) && previousY >= block.y + block.height;
}
// Za udar slijeva provjeravamo prethodni desni rub loptice.
function leftCollision(block, ball, previousX) {
    return detectCollision(block, ball) && previousX + ball.width <= block.x;
}
// Za udar zdesna provjeravamo prethodni lijevi rub loptice.
function rightCollision(block, ball, previousX) {
    return detectCollision(block, ball) && previousX >= block.x + block.width;
}

// Poravnava lopticu s gornjim ili donjim rubom i obrće smjer po osi y.
function verticalCollision(block, ball, hitTop) {
    ball.y = hitTop
        ? block.y - ball.height
        : block.y + block.height;

    ball.velocityY = -ball.velocityY;
}

// Poravnava lopticu s bočnim rubom i obrće smjer po osi x.
function horizontalCollision(block, ball, hitLeft) {
    ball.x = hitLeft
        ? block.x - ball.width
        : block.x + block.width;

    ball.velocityX = -ball.velocityX;
}

// Stvara novu mrežu cigli i centrira je po širini platna.
function createBlocks() {
    blockArray = [];
    // Između deset cigli nalazi se devet razmaka.
    const totalBlockWidth = BLOCK_COLUMNS * BLOCK_WIDTH + (BLOCK_COLUMNS - 1) * BLOCK_HORIZONTAL_GAP;
    const BLOCK_START_X = (board.width - totalBlockWidth) / 2;
    for (let i = 0; i < BLOCK_ROWS; i++) {
        for (let j = 0; j < BLOCK_COLUMNS; j++) {
            // Svaku ciglu spremamo s položajem, bojom retka i oznakom broken.
            let block = {
                x: BLOCK_START_X + j * (BLOCK_WIDTH + BLOCK_HORIZONTAL_GAP),
                y: BLOCK_START_Y + i * (BLOCK_HEIGHT + BLOCK_VERTICAL_GAP),
                width: BLOCK_WIDTH,
                height: BLOCK_HEIGHT,
                color: BLOCK_COLORS[i],
                broken: false
            }
            blockArray.push(block)
        }
    }
}

// Određuje stranu udara, odbija lopticu i vraća vrstu sudara.
function resolveCollision(block, ball, previousX, previousY) {

    const hitTop = topCollision(block, ball, previousY);
    const hitBottom = bottomCollision(block, ball, previousY);
    const hitLeft = leftCollision(block, ball, previousX);
    const hitRight = rightCollision(block, ball, previousX);

    if ((hitTop || hitBottom) && (hitLeft || hitRight)) {
        // Ako su moguće dvije strane, računamo početne udaljenosti do oba ruba.
        const dx = hitLeft
            ? block.x - (previousX + ball.width)
            : previousX - (block.x + block.width);

        const dy = hitTop
            ? block.y - (previousY + ball.height)
            : previousY - (block.y + block.height);

        // tx i ty su dijelovi kadra potrebni da loptica dosegne svaki rub.
        const tx = (dx) / Math.abs(ball.velocityX);
        const ty = (dy) / Math.abs(ball.velocityY);

        // Kad se vremena podudaraju, u kutu obrćemo obje komponente brzine.
        if (Math.abs(tx - ty) <= EPSILON) {
            verticalCollision(block, ball, hitTop);
            horizontalCollision(block, ball, hitLeft);
            return "corner"
        }
        // Kasnije dosegnuti rub određuje os odbijanja.
        else if (ty < tx) {
            horizontalCollision(block, ball, hitLeft);
            return "side"
        }
        else {
            verticalCollision(block, ball, hitTop);
            return "side"
        }
    }
    else if ((hitTop || hitBottom)) {
        verticalCollision(block, ball, hitTop);
        return "side"
    }
    else if ((hitLeft || hitRight)) {
        horizontalCollision(block, ball, hitLeft);
        return "side"
    }
    else {
        return "none"
    }
}

// Centrira naslov igre i uputu za početak.
function drawStartScreen() {

    context.fillStyle = 'white';
    context.font = 'bold 36px Verdana';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText("BREAKOUT", board.width / 2, board.height / 2);
    context.font = 'italic bold 18px Verdana';
    // Pomak od 29 px ostavlja oko 10 px između redaka teksta.
    context.fillText("Press SPACE to begin", board.width / 2, board.height / 2 + 29);
}
// Prikazuje poruku o pobjedi ili porazu u sredini platna.
function drawScreen(message) {

    context.fillStyle = 'yellow';
    context.font = 'bold 40px Verdana';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(message, board.width / 2, board.height / 2);
}

// Vraća objekte i bodove na početne vrijednosti, a rekord ostaje.
function resetGame() {
    player = {
        x: board.width / 2 - playerWidth / 2,
        y: board.height - playerHeight - 5,
        width: playerWidth,
        height: playerHeight,
        velocityX: playerVelocityX
    }

    // Lopticu postavljamo na sredinu gornjeg ruba palice.
    ball = {
        x: player.x + player.width / 2 - ballWidth / 2,
        y: player.y - ballHeight,
        width: ballWidth,
        height: ballHeight,
        velocityX: ballVelocityX,
        velocityY: ballVelocityY
    }

    // Generiramo svih 50 cigli za novu partiju.
    createBlocks();

    score = 0;
}

// Sjenčanjem unutarnjih rubova stvaramo dojam dubine.
function drawShadedRect(object, color, borderWidth) {

    const { x, y, width, height } = object;

    // Bočne rubove skraćujemo da se kutovi ne oboje dvaput.
    const sideHeight = height - 2 * borderWidth;

    // Spremamo postavke crtanja i vraćamo ih nakon sjenčanja.
    context.save();

    context.fillStyle = color;
    context.fillRect(x, y, width, height);

    // Bijelom posvjetljujemo gornji i lijevi rub.
    context.fillStyle = "rgba(255, 255, 255, 0.55)";
    context.fillRect(x, y, width, borderWidth);
    context.fillRect(x, y + borderWidth, borderWidth, sideHeight);

    // Crnom zatamnjujemo donji i desni rub.
    context.fillStyle = "rgba(0, 0, 0, 0.4)";
    context.fillRect(x, y + height - borderWidth, width, borderWidth);
    context.fillRect(x + width - borderWidth, y + borderWidth, borderWidth, sideHeight);

    context.restore();
}

// Crta palicu, lopticu i samo one cigle koje nisu razbijene.
function drawGameObjects() {

    drawShadedRect(player, "lightgrey", 2);

    drawShadedRect(ball, "lightgrey", 1);

    for (const block of blockArray) {
        if (!block.broken) {
            drawShadedRect(block, block.color, 2);
        }
    }
}