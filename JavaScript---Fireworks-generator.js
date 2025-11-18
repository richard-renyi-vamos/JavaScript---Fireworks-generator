<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dynamic Fireworks Simulator</title>
    <script>
        // Load the Tailwind CSS library for basic styling
        document.write('<script src="https://cdn.tailwindcss.com"></' + 'script>');
    </script>
    <style>
        /* Custom styles for the fireworks background and canvas */
        body {
            margin: 0;
            overflow: hidden;
            background-color: #0d0d1a; /* Very dark blue/purple night sky */
            font-family: 'Inter', sans-serif;
            color: white;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
        }

        canvas {
            display: block;
            background-color: transparent;
            touch-action: none; /* Prevent scrolling on mobile devices when tapping/dragging */
            position: absolute;
            top: 0;
            left: 0;
        }

        .controls {
            position: fixed;
            bottom: 1rem;
            left: 50%;
            transform: translateX(-50%);
            padding: 0.5rem 1rem;
            background-color: rgba(0, 0, 0, 0.5);
            border-radius: 0.5rem;
            text-align: center;
            font-size: 0.9rem;
            z-index: 10;
            color: #ccc;
            border: 1px solid #333;
        }

        .controls strong {
            color: #fff;
        }
    </style>
</head>
<body>
    <canvas id="fireworksCanvas"></canvas>

    <div class="controls">
        <p><strong>Click or Tap</strong> to launch a new firework!</p>
    </div>

    <script>
        // --- Canvas and Global Setup ---
        const canvas = document.getElementById('fireworksCanvas');
        const ctx = canvas.getContext('2d');

        let width = window.innerWidth;
        let height = window.innerHeight;

        // Arrays to hold all active firework rockets and explosion particles
        let fireworks = [];
        let particles = [];
        const gravity = 0.05;
        const friction = 0.999;
        const trailFadingFactor = 'rgba(13, 13, 26, 0.1)'; // Dark color with low opacity for trails

        /**
         * Adjusts the canvas size to the window dimensions.
         */
        function resizeCanvas() {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
        }

        // Set initial size and listen for window resize
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        /**
         * Generates a random color string (HSL format) for the firework.
         * @returns {string} The HSL color string.
         */
        function randomColor() {
            const hue = Math.floor(Math.random() * 360);
            return `hsl(${hue}, 100%, 70%)`;
        }

        // --- Particle Class (For explosion sparks) ---
        class Particle {
            constructor(x, y, color, vx, vy) {
                this.x = x;
                this.y = y;
                this.color = color;
                this.vx = vx;
                this.vy = vy;
                this.alpha = 1;
                this.decay = Math.random() * 0.015 + 0.01;
                this.size = Math.random() * 2 + 1;
                this.initialSize = this.size;
            }

            update() {
                // Apply gravity and friction
                this.vy += gravity;
                this.vx *= friction;
                this.vy *= friction;

                // Update position
                this.x += this.vx;
                this.y += this.vy;

                // Fade out
                this.alpha -= this.decay;

                // Shrink particle slightly
                this.size *= 0.99;
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.alpha;
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
                ctx.fill();
                ctx.restore();
            }
        }

        // --- Firework Class (For ascending rocket) ---
        class Firework {
            constructor(startX, startY, endX, endY) {
                this.x = startX;
                this.y = startY;
                this.startX = startX;
                this.startY = startY;
                this.endX = endX;
                this.endY = endY;

                // Calculate velocity to reach the target
                const distance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
                const speed = 4 + (Math.random() * 2); // Random initial speed
                const angle = Math.atan2(endY - startY, endX - startX);

                this.vx = Math.cos(angle) * speed;
                this.vy = Math.sin(angle) * speed;

                this.color = randomColor();
                this.distanceTraveled = 0;
                this.distanceToTarget = distance;
                this.trail = [];
                this.trailLimit = 3;
            }

            update() {
                // Add current position to trail
                this.trail.push({ x: this.x, y: this.y });

                // Keep trail length limited
                if (this.trail.length > this.trailLimit) {
                    this.trail.shift();
                }

                // Check if target is reached
                const prevDistance = this.distanceTraveled;
                this.distanceTraveled = Math.sqrt(
                    Math.pow(this.x - this.startX, 2) +
                    Math.pow(this.y - this.startY, 2)
                );

                if (prevDistance >= this.distanceToTarget) {
                    return true; // Return true to indicate explosion
                }

                // Update position and velocity (gravity subtly pulls it down, making the arc natural)
                this.vx *= 0.995;
                this.vy += gravity * 0.1; // Slower gravity for ascent
                this.x += this.vx;
                this.y += this.vy;

                return false; // Not exploded yet
            }

            draw() {
                // Draw the main rocket dot
                ctx.save();
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 2, 0, Math.PI * 2, false);
                ctx.fill();
                ctx.restore();

                // Draw the trail
                ctx.save();
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(this.trail[0].x, this.trail[0].y);
                for (let i = 1; i < this.trail.length; i++) {
                    ctx.lineTo(this.trail[i].x, this.trail[i].y);
                }
                ctx.stroke();
                ctx.restore();
            }

            explode() {
                const particleCount = 80; // Number of sparks in the explosion
                for (let i = 0; i < particleCount; i++) {
                    // Create particles with diverging velocities (explosion effect)
                    const angle = (i / particleCount) * Math.PI * 2;
                    const speed = Math.random() * 5 + 0.5;
                    const vx = Math.cos(angle) * speed;
                    const vy = Math.sin(angle) * speed;

                    particles.push(new Particle(this.x, this.y, this.color, vx, vy));
                }
            }
        }

        /**
         * Launches a new firework from the bottom center towards the click/tap coordinates.
         * @param {number} x The target X coordinate.
         * @param {number} y The target Y coordinate.
         */
        function launchFirework(x, y) {
            const startX = width / 2;
            const startY = height;
            fireworks.push(new Firework(startX, startY, x, y));
        }

        // --- Event Listeners for Interaction ---

        canvas.addEventListener('click', (e) => {
            const x = e.clientX;
            const y = e.clientY;
            launchFirework(x, y);
        });

        canvas.addEventListener('touchstart', (e) => {
            // Prevent default touch behavior (like scrolling)
            e.preventDefault();
            // Use the first touch point
            const touch = e.touches[0];
            const x = touch.clientX;
            const y = touch.clientY;
            launchFirework(x, y);
        });

        // --- Animation Loop ---

        /**
         * The main game loop for updating and drawing all elements.
         */
        function animate() {
            // 1. Clear/Fade the screen to create trails
            // We draw a semi-transparent dark rectangle over the entire screen.
            // This slowly fades previous frames, creating the beautiful light trails.
            ctx.fillStyle = trailFadingFactor;
            ctx.fillRect(0, 0, width, height);

            // 2. Update and Draw Fireworks (Ascending Rockets)
            for (let i = fireworks.length - 1; i >= 0; i--) {
                const fw = fireworks[i];
                const exploded = fw.update();
                fw.draw();

                if (exploded) {
                    fw.explode();
                    fireworks.splice(i, 1); // Remove the firework rocket
                }
            }

            // 3. Update and Draw Particles (Explosion Sparks)
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.update();
                p.draw();

                // Remove particle if it has faded out
                if (p.alpha <= p.decay) {
                    particles.splice(i, 1);
                }
            }

            // Loop
            requestAnimationFrame(animate);
        }

        // Start the animation loop when the window is loaded
        window.onload = function() {
            // Launch a few initial fireworks for immediate visual feedback
            launchFirework(width * 0.3, height * 0.2);
            setTimeout(() => launchFirework(width * 0.5, height * 0.3), 500);
            setTimeout(() => launchFirework(width * 0.7, height * 0.2), 1000);

            // Start the main loop
            animate();
        }

    </script>
</body>
</html>

