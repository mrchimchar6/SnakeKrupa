
window.onload = function() {
    // Get the canvas and context
    var canvas = document.getElementById("viewport"); 
    var context = canvas.getContext("2d");
    
    // Timing and frames per second
    var lastframe = 0;
    var fpstime = 0;
    var framecount = 0;
    var fps = 0;
    var initialized = false;
    
    // Images
    var images = [];
    var tileimage;
    
    // Image loading global variables
    var loadcount = 0;
    var loadtotal = 0;
    var preloaded = false;

    // --- MOBILE SWIPE LOGIC ---
    var touchStartX = 0;
    var touchStartY = 0;

    canvas.addEventListener('touchstart', function(e) {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
        if (gameover) tryNewGame();
    }, {passive: false});

    canvas.addEventListener('touchend', function(e) {
        var touchEndX = e.changedTouches[0].screenX;
        var touchEndY = e.changedTouches[0].screenY;
        handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
    }, {passive: false});

    function handleSwipe(startX, startY, endX, endY) {
        var dx = endX - startX;
        var dy = endY - startY;
        var absX = Math.abs(dx);
        var absY = Math.abs(dy);

        // Threshold of 30 pixels to prevent accidental shakes
        if (Math.max(absX, absY) > 30) { 
            if (absX > absY) {
                // Horizontal Swipe
                if (dx > 0 && snake.direction != 3) snake.direction = 1; // Right
                else if (dx < 0 && snake.direction != 1) snake.direction = 3; // Left
            } else {
                // Vertical Swipe
                if (dy > 0 && snake.direction != 0) snake.direction = 2; // Down
                else if (dy < 0 && snake.direction != 2) snake.direction = 0; // Up
            }
        }
    }
    
    // Load images
    function loadImages(imagefiles) {
        loadcount = 0;
        loadtotal = imagefiles.length;
        preloaded = false;
        var loadedimages = [];
        for (var i=0; i<imagefiles.length; i++) {
            var image = new Image();
            image.onload = function () {
                loadcount++;
                if (loadcount == loadtotal) preloaded = true;
            };
            image.src = imagefiles[i];
            loadedimages[i] = image;
        }
        return loadedimages;
    }
    
    // Level properties
    var Level = function (columns, rows, tilewidth, tileheight) {
        this.columns = columns;
        this.rows = rows;
        this.tilewidth = tilewidth;
        this.tileheight = tileheight;
        this.tiles = [];
        for (var i=0; i<this.columns; i++) {
            this.tiles[i] = [];
            for (var j=0; j<this.rows; j++) {
                this.tiles[i][j] = 0;
            }
        }
    };
    
    Level.prototype.generate = function() {
        for (var i=0; i<this.columns; i++) {
            for (var j=0; j<this.rows; j++) {
                if (i == 0 || i == this.columns-1 || j == 0 || j == this.rows-1) {
                    this.tiles[i][j] = 1; // Wall
                } else {
                    this.tiles[i][j] = 0; // Empty
                }
            }
        }
    };
    
    var Snake = function() {
        this.init(0, 0, 1, 10, 1);
    }
    
    Snake.prototype.directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    
    Snake.prototype.init = function(x, y, direction, speed, numsegments) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.speed = speed;
        this.movedelay = 0;
        this.segments = [];
        this.growsegments = 0;
        for (var i=0; i<numsegments; i++) {
            this.segments.push({x:this.x - i*this.directions[direction][0],
                                y:this.y - i*this.directions[direction][1]});
        }
    }
    
    Snake.prototype.grow = function() { this.growsegments++; };
    
    Snake.prototype.tryMove = function(dt) {
        this.movedelay += dt;
        return (this.movedelay > 1 / this.speed);
    };
    
    Snake.prototype.nextMove = function() {
        return {x: this.x + this.directions[this.direction][0], 
                y: this.y + this.directions[this.direction][1]};
    }
    
    Snake.prototype.move = function() {
        var nextmove = this.nextMove();
        this.x = nextmove.x;
        this.y = nextmove.y;
        var lastseg = this.segments[this.segments.length-1];
        var growx = lastseg.x;
        var growy = lastseg.y;

        for (var i=this.segments.length-1; i>=1; i--) {
            this.segments[i].x = this.segments[i-1].x;
            this.segments[i].y = this.segments[i-1].y;
        }
        if (this.growsegments > 0) {
            this.segments.push({x:growx, y:growy});
            this.growsegments--;
        }
        this.segments[0].x = this.x;
        this.segments[0].y = this.y;
        this.movedelay = 0;
    }

    var snake = new Snake();
    var level = new Level(20, 15, 32, 32);
    var score = 0;
    var gameover = true;
    var gameovertime = 1;
    var gameoverdelay = 0.5;
    
    function init() {
        images = loadImages(["snake-graphics.png"]);
        tileimage = images[0];
        canvas.addEventListener("mousedown", onMouseDown);
        document.addEventListener("keydown", onKeyDown);
        newGame();
        gameover = true;
        main(0);
    }
    
    function tryNewGame() {
        if (gameovertime > gameoverdelay) {
            newGame();
            gameover = false;
        }
    }
    
    function newGame() {
        snake.init(10, 10, 1, 10, 4);
        level.generate();
        addApple();
        score = 0;
        gameover = false;
    }
    
    function addApple() {
        var valid = false;
        while (!valid) {
            var ax = randRange(0, level.columns-1);
            var ay = randRange(0, level.rows-1);
            var overlap = false;
            for (var i=0; i<snake.segments.length; i++) {
                if (ax == snake.segments[i].x && ay == snake.segments[i].y) {
                    overlap = true; break;
                }
            }
            if (!overlap && level.tiles[ax][ay] == 0) {
                level.tiles[ax][ay] = 2;
                valid = true;
            }
        }
    }
    
    function main(tframe) {
        window.requestAnimationFrame(main);
        if (!initialized) {
            context.clearRect(0, 0, canvas.width, canvas.height);
            var loadpercentage = loadcount/loadtotal;
            context.strokeStyle = "#f7e697";
            context.lineWidth=3;
            context.strokeRect(18.5, canvas.height - 51, canvas.width-37, 32);
            context.fillStyle = "#f7e697";
            context.fillRect(18.5, canvas.height - 51, loadpercentage*(canvas.width-37), 32);
            if (preloaded) initialized = true;
        } else {
            update(tframe);
            render();
        }
    }
    
    function update(tframe) {
        var dt = (tframe - lastframe) / 1000;
        lastframe = tframe;
        updateFps(dt);
        if (!gameover) updateGame(dt);
        else gameovertime += dt;
    }
    
    function updateGame(dt) {
        if (snake.tryMove(dt)) {
            var nextmove = snake.nextMove();
            var nx = nextmove.x;
            var ny = nextmove.y;
            
            if (nx >= 0 && nx < level.columns && ny >= 0 && ny < level.rows) {
                if (level.tiles[nx][ny] == 1) gameover = true;
                for (var i=0; i<snake.segments.length; i++) {
                    if (nx == snake.segments[i].x && ny == snake.segments[i].y) {
                        gameover = true; break;
                    }
                }
                if (!gameover) {
                    snake.move();
                    if (level.tiles[nx][ny] == 2) {
                        level.tiles[nx][ny] = 0;
                        addApple();
                        snake.grow();
                        score++;
                    }
                }
            } else { gameover = true; }
            if (gameover) gameovertime = 0;
        }
    }
    
    function updateFps(dt) {
        if (fpstime > 0.25) {
            fps = Math.round(framecount / fpstime);
            fpstime = 0; framecount = 0;
        }
        fpstime += dt; framecount++;
    }
    
    function render() {
        // Darkened background to match modern UI
        context.fillStyle = "#1a1d24"; 
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        drawLevel();
        drawSnake();

        // HUD Score
        context.fillStyle = "rgba(255, 255, 255, 0.5)";
        context.font = "12px Verdana";
        context.fillText("Score: " + score, 10, 20);
            
        if (gameover) {
            context.fillStyle = "rgba(0, 0, 0, 0.6)";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = "#f7e697"; // Matches skin/yellow theme
            context.font = "24px Verdana";
            drawCenterText("PRESS ANY KEY TO START", 0, canvas.height/2, canvas.width);
        }
    }
    
    function drawLevel() {
        for (var i=0; i<level.columns; i++) {
            for (var j=0; j<level.rows; j++) {
                var tile = level.tiles[i][j];
                var tilex = i*level.tilewidth;
                var tiley = j*level.tileheight;
                
                if (tile == 0) {
                    // Empty grid cells
                    context.fillStyle = "#1f232b";
                    context.fillRect(tilex, tiley, level.tilewidth-1, level.tileheight-1);
                } else if (tile == 1) {
                    // Darker walls
                    context.fillStyle = "#2c313c";
                    context.fillRect(tilex, tiley, level.tilewidth, level.tileheight);
                } else if (tile == 2) {
                    // Apple background
                    context.fillStyle = "#1f232b";
                    context.fillRect(tilex, tiley, level.tilewidth-1, level.tileheight-1);
                    // Apple Sprite logic preserved
                    context.drawImage(tileimage, 0, 3*64, 64, 64, tilex, tiley, level.tilewidth, level.tileheight);
                }
            }
        }
    }
    
    function drawSnake() {
        for (var i=0; i<snake.segments.length; i++) {
            var segment = snake.segments[i];
            var tilex = segment.x*level.tilewidth;
            var tiley = segment.y*level.tileheight;
            var tx = 0, ty = 0;
            
            if (i == 0) {
                var nseg = snake.segments[i+1];
                if (segment.y < nseg.y) { tx = 3; ty = 0; }
                else if (segment.x > nseg.x) { tx = 4; ty = 0; }
                else if (segment.y > nseg.y) { tx = 4; ty = 1; }
                else if (segment.x < nseg.x) { tx = 3; ty = 1; }
            } else if (i == snake.segments.length-1) {
                var pseg = snake.segments[i-1];
                if (pseg.y < segment.y) { tx = 3; ty = 2; }
                else if (pseg.x > segment.x) { tx = 4; ty = 2; }
                else if (pseg.y > segment.y) { tx = 4; ty = 3; }
                else if (pseg.x < segment.x) { tx = 3; ty = 3; }
            } else {
                var pseg = snake.segments[i-1];
                var nseg = snake.segments[i+1];
                if (pseg.x < segment.x && nseg.x > segment.x || nseg.x < segment.x && pseg.x > segment.x) { tx = 1; ty = 0; }
                else if (pseg.x < segment.x && nseg.y > segment.y || nseg.x < segment.x && pseg.y > segment.y) { tx = 2; ty = 0; }
                else if (pseg.y < segment.y && nseg.y > segment.y || nseg.y < segment.y && pseg.y > segment.y) { tx = 2; ty = 1; }
                else if (pseg.y < segment.y && nseg.x < segment.x || nseg.y < segment.y && pseg.x < segment.x) { tx = 2; ty = 2; }
                else if (pseg.x > segment.x && nseg.y < segment.y || nseg.x > segment.x && pseg.y < segment.y) { tx = 0; ty = 1; }
                else if (pseg.y > segment.y && nseg.x > segment.x || nseg.y > segment.y && pseg.x > segment.x) { tx = 0; ty = 0; }
            }
            context.drawImage(tileimage, tx*64, ty*64, 64, 64, tilex, tiley, level.tilewidth, level.tileheight);
        }
    }
    
    function drawCenterText(text, x, y, width) {
        var textdim = context.measureText(text);
        context.fillText(text, x + (width-textdim.width)/2, y);
    }
    
    function randRange(low, high) {
        return Math.floor(low + Math.random()*(high-low+1));
    }
    
    function onMouseDown(e) { if (gameover) tryNewGame(); }
    
    function onKeyDown(e) {
        if (gameover) tryNewGame();
        else {
            if ((e.keyCode == 37 || e.keyCode == 65) && snake.direction != 1) snake.direction = 3;
            else if ((e.keyCode == 38 || e.keyCode == 87) && snake.direction != 2) snake.direction = 0;
            else if ((e.keyCode == 39 || e.keyCode == 68) && snake.direction != 3) snake.direction = 1;
            else if ((e.keyCode == 40 || e.keyCode == 83) && snake.direction != 0) snake.direction = 2;
        }
    }
    
    init();
};