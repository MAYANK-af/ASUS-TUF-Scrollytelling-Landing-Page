/* app.js - ASUS TUF Gaming Scrollytelling & Interactive Showcase Engine */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // 1. CONFIGURATION & CONSTANTS
    // -------------------------------------------------------------------------
    const FRAME_COUNT_MAIN = 120;
    const FRAME_COUNT_SUB = 60;
    
    // Directory paths
    const DIR_LAPTOP = 'ezgif-449bf3c1a9550001-jpg';
    const DIR_GPU = 'ezgif-7dc553cc1e736d0e-jpg';
    const DIR_SPEAKERS = 'ezgif-48716d3e908cba59-jpg';

    // -------------------------------------------------------------------------
    // 2. STATE VARIABLES
    // -------------------------------------------------------------------------
    const imagesMain = [];
    const imagesGpu = [];
    const imagesSpeakers = [];
    
    let loadedImagesCount = 0;
    const totalImagesToLoad = FRAME_COUNT_MAIN + FRAME_COUNT_SUB + FRAME_COUNT_SUB; // 120 + 60 + 60 = 240

    // Canvas & scroll physics variables
    const canvasMain = document.getElementById('hero-canvas');
    const ctxMain = canvasMain.getContext('2d');
    
    let currentFrame = 1;
    let targetFrame = 1;
    const lerpFactor = 0.085; // Butter smooth dampening factor

    // Interactive specs cards scrubbing state
    const cardGpu = document.getElementById('card-gpu');
    const canvasGpu = document.getElementById('canvas-gpu');
    const ctxGpu = canvasGpu.getContext('2d');
    
    const cardSpeakers = document.getElementById('card-speakers');
    const canvasSpeakers = document.getElementById('canvas-speakers');
    const ctxSpeakers = canvasSpeakers.getContext('2d');

    let gpuTargetFrame = 0; // 0-based index
    let gpuCurrentFrame = 0;
    let speakersTargetFrame = 0;
    let speakersCurrentFrame = 0;

    let isHoveringGpu = false;
    let isHoveringSpeakers = false;
    
    let lastActiveBeatId = null;

    // -------------------------------------------------------------------------
    // 3. IMAGE PRELOADER
    // -------------------------------------------------------------------------
    const loaderProgress = document.getElementById('loader-progress');
    const loaderLabel = document.getElementById('loader-label');
    const loadingScreen = document.getElementById('loading-screen');

    function getFrameFilename(index) {
        // Maps 1-based index to 3-digit padded string (001, 002, ...)
        return `ezgif-frame-${String(index).padStart(3, '0')}.jpg`;
    }

    function checkPreloadProgress() {
        loadedImagesCount++;
        const percent = Math.floor((loadedImagesCount / totalImagesToLoad) * 100);
        
        loaderProgress.style.width = `${percent}%`;
        loaderLabel.textContent = `Preloading Assets (${percent}%)`;

        if (loadedImagesCount === totalImagesToLoad) {
            // Preloading completed! Trigger mechanical vault shutter split reveal
            setTimeout(() => {
                loadingScreen.classList.add('shutter-open');
                
                // Play cinematic deep bass drop sound sweep
                playClickSound(300, 0.45);
                playGlitchSound();
                
                // Initialize canvas sizes & initial frames
                resizeCanvas(canvasMain, ctxMain);
                resizeCanvas(canvasGpu, ctxGpu);
                resizeCanvas(canvasSpeakers, ctxSpeakers);
                
                // Render initial frames
                drawFrame(ctxMain, imagesMain[0]);
                drawFrame(ctxGpu, imagesGpu[0]);
                drawFrame(ctxSpeakers, imagesSpeakers[0]);
                
                // Trigger scroll handlers & start animation loop
                handleScroll();
                animate(); 
                
                // Remove preloader screen completely after slide finishes to prevent intercepting clicks
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                }, 1300);
            }, 600);
        }
    }

    function preloadAllSequences() {
        // A. Preload Laptop Main Sequence (120 frames out of 240, using every 2nd frame)
        for (let i = 0; i < FRAME_COUNT_MAIN; i++) {
            const frameIndex = (i * 2) + 1; // 1, 3, 5, ..., 239
            const img = new Image();
            img.src = `${DIR_LAPTOP}/${getFrameFilename(frameIndex)}`;
            img.onload = checkPreloadProgress;
            img.onerror = () => {
                console.error(`Failed to load main laptop frame: ${img.src}`);
                checkPreloadProgress();
            };
            imagesMain.push(img);
        }

        // B. Preload GPU Sequence (60 frames out of 240, using every 4th frame)
        for (let i = 0; i < FRAME_COUNT_SUB; i++) {
            const frameIndex = (i * 4) + 1; // 1, 5, 9, ..., 237
            const img = new Image();
            img.src = `${DIR_GPU}/${getFrameFilename(frameIndex)}`;
            img.onload = checkPreloadProgress;
            img.onerror = checkPreloadProgress;
            imagesGpu.push(img);
        }

        // C. Preload Speakers Sequence (60 frames out of 240, using every 4th frame)
        for (let i = 0; i < FRAME_COUNT_SUB; i++) {
            const frameIndex = (i * 4) + 1; // 1, 5, 9, ..., 237
            const img = new Image();
            img.src = `${DIR_SPEAKERS}/${getFrameFilename(frameIndex)}`;
            img.onload = checkPreloadProgress;
            img.onerror = checkPreloadProgress;
            imagesSpeakers.push(img);
        }
    }

    // Start loading sequence
    preloadAllSequences();

    // -------------------------------------------------------------------------
    // 4. CANVAS RENDERING MATH (CONTAIN & CENTER)
    // -------------------------------------------------------------------------
    function resizeCanvas(canvas, ctx) {
        // Set canvas buffer width/height to physical rendering size
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        
        // Do NOT scale context to prevent subpixel scaling blur. We draw directly at physical resolution.

        // Upscale image smoothing quality for pristine sharp details (Retina / 4K optimization)
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
    }

    function drawFrame(ctx, img) {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        
        const canvas = ctx.canvas;
        // Use physical dimensions directly
        const width = canvas.width;
        const height = canvas.height;

        // Double-insure high-quality smoothing states on every frame draw to override browser clears
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Edge Crop: Crop 100px from left/top, 120px from right/bottom to completely hide corner Gemini/Veo watermarks
        const cropLeft = 100;
        const cropRight = 120;
        const cropTop = 100;
        const cropBottom = 120;

        const srcX = cropLeft;
        const srcY = cropTop;
        const srcWidth = img.width - (cropLeft + cropRight);
        const srcHeight = img.height - (cropTop + cropBottom);

        // Perform "contain" calculations based on the cropped source
        const imageRatio = srcWidth / srcHeight;
        const canvasRatio = width / height;

        let renderWidth, renderHeight;
        let renderX, renderY;

        if (imageRatio > canvasRatio) {
            // Cropped source is wider than canvas
            renderWidth = width;
            renderHeight = width / imageRatio;
            renderX = 0;
            renderY = (height - renderHeight) / 2;
        } else {
            // Cropped source is taller than canvas
            renderHeight = height;
            renderWidth = height * imageRatio;
            renderX = (width - renderWidth) / 2;
            renderY = 0;
        }

        // Deep pure black background clear to prevent edge bleed
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        
        // Draw the cropped frame centered, completely cropping out edge watermarks
        ctx.drawImage(
            img, 
            srcX, srcY, srcWidth, srcHeight, // Source rectangle
            renderX, renderY, renderWidth, renderHeight // Destination rectangle
        );
    }

    // -------------------------------------------------------------------------
    // 5. SCROLL-BOUND MAIN ENGINE
    // -------------------------------------------------------------------------
    const scrollyContainer = document.getElementById('overview');
    const beats = [
        { id: 'beat-intro', start: 0, end: 0.15, nav: 'nav-item-overview' },
        { id: 'beat-engineering', start: 0.15, end: 0.45, nav: 'nav-item-engineering' },
        { id: 'beat-cooling', start: 0.45, end: 0.70, nav: 'nav-item-cooling' },
        { id: 'beat-performance', start: 0.70, end: 0.85, nav: 'nav-item-performance' },
        { id: 'beat-reassembly', start: 0.85, end: 1.0, nav: 'nav-item-overview' }
    ];

    const navbar = document.getElementById('main-navbar');
    const scrollIndicator = document.getElementById('hero-scroll-indicator');

    function handleScroll() {
        const rect = scrollyContainer.getBoundingClientRect();
        
        // Calculate raw scroll progress
        const totalScrollableHeight = rect.height - window.innerHeight;
        const scrollFraction = -rect.top / totalScrollableHeight;
        const progress = Math.max(0, Math.min(1, scrollFraction));

        // A. Calculate target frame index
        // Frame Index maps as follows:
        // - 0% to 15%: Start assembled (Frame index 1)
        // - 15% to 45%: Disassembles (Frame index 1 to 120)
        // - 45% to 85%: Exploded diagram hold (Frame index 120)
        // - 85% to 100%: Graceful reassembly (Frame index 120 back to 1)
        if (progress <= 0.15) {
            targetFrame = 1;
        } else if (progress <= 0.45) {
            const beatFraction = (progress - 0.15) / 0.30;
            targetFrame = 1 + (beatFraction * (FRAME_COUNT_MAIN - 1));
        } else if (progress <= 0.85) {
            targetFrame = FRAME_COUNT_MAIN;
        } else {
            const beatFraction = (progress - 0.85) / 0.15;
            targetFrame = FRAME_COUNT_MAIN - (beatFraction * (FRAME_COUNT_MAIN - 1));
        }

        // B. Update Navbar visual state
        if (-rect.top > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // C. Update Scroll indicator
        if (progress > 0.05) {
            scrollIndicator.classList.add('hidden');
        } else {
            scrollIndicator.classList.remove('hidden');
        }

        // D. Narrative synchronizer: Toggle active class on text blocks
        let currentActiveBeatId = null;
        beats.forEach(beat => {
            const element = document.getElementById(beat.id);
            const navElement = document.getElementById(beat.nav);
            
            if (progress >= beat.start && progress < beat.end) {
                element.classList.add('active');
                currentActiveBeatId = beat.id;
                if (navElement) {
                    document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
                    navElement.classList.add('active');
                }
            } else {
                element.classList.remove('active');
            }
        });

        // Trigger chromatic glitch filter & whoosh sweep when storytelling beat changes
        if (currentActiveBeatId && currentActiveBeatId !== lastActiveBeatId) {
            lastActiveBeatId = currentActiveBeatId;
            
            document.body.classList.add('glitch-active');
            setTimeout(() => {
                document.body.classList.remove('glitch-active');
            }, 400);

            // Play futuristic synth whoosh sound (if unmuted)
            playGlitchSound();
        }

        // F. Update tactical hotspots visibility based on current scroll progress
        updateHotspotsVisibility(progress);

        // Special handling for the bottom section navbar highlight
        const specsSection = document.getElementById('specs');
        const specsRect = specsSection.getBoundingClientRect();
        if (specsRect.top < window.innerHeight / 2) {
            document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
            document.getElementById('nav-item-specs').classList.add('active');
        }

        // E. Real-time Telemetry HUD Panel Overlay Synchronizer
        const gpuTempText = document.getElementById('hud-gpu-temp');
        const gpuBar = document.getElementById('hud-gpu-bar');
        const fanSpeedText = document.getElementById('hud-fan-speed');
        const fanBar = document.getElementById('hud-fan-bar');
        const sysStateText = document.getElementById('hud-sys-state');

        if (gpuTempText && gpuBar && fanSpeedText && fanBar && sysStateText) {
            let temp = "48°C";
            let tempPct = 48;
            let speed = "1200 RPM";
            let speedPct = 20;
            let state = "NOMINAL";
            let stateColor = "#78BE20";
            let stateBg = "rgba(120, 190, 32, 0.08)";
            let stateBorder = "rgba(120, 190, 32, 0.15)";
            let logToAdd = null;

            if (progress <= 0.15) {
                temp = "48°C"; tempPct = 48;
                speed = "1200 RPM"; speedPct = 20;
                state = "NOMINAL";
            } else if (progress <= 0.45) {
                temp = "58°C"; tempPct = 58;
                speed = "3200 RPM"; speedPct = 55;
                state = "REVEAL_ACTIVE";
                stateColor = "#FFD700";
                stateBg = "rgba(255, 215, 0, 0.08)";
                stateBorder = "rgba(255, 215, 0, 0.15)";
                logToAdd = "[GPU] DEPLOYING ADA LOVELACE CHIP ENGINE...";
            } else if (progress <= 0.70) {
                temp = "68°C"; tempPct = 68;
                speed = "5800 RPM"; speedPct = 95;
                state = "THERMAL_MAX";
                stateColor = "#FFD700";
                stateBg = "rgba(255, 215, 0, 0.08)";
                stateBorder = "rgba(255, 215, 0, 0.15)";
                logToAdd = "[COOLING] DUAL ARC FLOW FANS OPERATING AT 100%";
            } else if (progress <= 0.85) {
                temp = "72°C"; tempPct = 72;
                speed = "5400 RPM"; speedPct = 90;
                state = "RTX_OVERCLOCK";
                stateColor = "#FFD700";
                stateBg = "rgba(255, 215, 0, 0.08)";
                stateBorder = "rgba(255, 215, 0, 0.15)";
                logToAdd = "[GPU] TENSOR CORES RUNNING FULL PREDICTIONS...";
            } else {
                temp = "52°C"; tempPct = 52;
                speed = "2200 RPM"; speedPct = 35;
                state = "READY_TO_DEPLOY";
                logToAdd = "[SYS] CHASSIS REASSEMBLED & LOCKED.";
            }

            gpuTempText.textContent = temp;
            gpuBar.style.width = `${tempPct}%`;
            fanSpeedText.textContent = speed;
            fanBar.style.width = `${speedPct}%`;
            sysStateText.textContent = state;
            
            sysStateText.style.color = stateColor;
            sysStateText.style.backgroundColor = stateBg;
            sysStateText.style.borderColor = stateBorder;

            if (logToAdd && Math.random() < 0.05) {
                appendHudConsoleLog(logToAdd);
            }
        }
    }

    window.addEventListener('scroll', handleScroll);

    // E. Navbar Click Interceptor for Smooth Scroll to Story Beats
    const navLinks = {
        'nav-item-overview': 0, // 0% scroll
        'nav-item-engineering': 0.30, // 30% scroll (middle of 15% - 45%)
        'nav-item-cooling': 0.58, // 58% scroll (middle of 45% - 70%)
        'nav-item-performance': 0.78 // 78% scroll (middle of 70% - 85%)
    };

    Object.keys(navLinks).forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                
                const rect = scrollyContainer.getBoundingClientRect();
                const totalScrollableHeight = rect.height - window.innerHeight;
                const targetFraction = navLinks[id];
                
                // Calculate absolute scroll top
                const scrollTop = window.scrollY + rect.top + (targetFraction * totalScrollableHeight);
                
                window.scrollTo({
                    top: scrollTop,
                    behavior: 'smooth'
                });
            });
        }
    });

    // Special click handler for Specs link
    const btnSpecs = document.getElementById('nav-item-specs');
    if (btnSpecs) {
        btnSpecs.addEventListener('click', (e) => {
            e.preventDefault();
            const specsSection = document.getElementById('specs');
            specsSection.scrollIntoView({ behavior: 'smooth' });
        });
    }

    // -------------------------------------------------------------------------
    // 6. INTERACTIVE SPEC CARDS HOVER/DRAG SCRUBBER
    // -------------------------------------------------------------------------
    function setupScrubCard(card, canvas, ctx, images, hoverStateSetter, targetFrameSetter) {
        let isDragging = false;
        let startX = 0;

        function getScrubFraction(clientX) {
            const rect = card.getBoundingClientRect();
            const posX = clientX - rect.left;
            return Math.max(0, Math.min(1, posX / rect.width));
        }

        // Desktop Hover-to-Scrub movement
        card.addEventListener('mousemove', (e) => {
            if (isDragging) return;
            const pct = getScrubFraction(e.clientX);
            const frameIdx = Math.floor(pct * (FRAME_COUNT_SUB - 1));
            targetFrameSetter(frameIdx);
        });

        card.addEventListener('mouseenter', () => {
            hoverStateSetter(true);
        });

        card.addEventListener('mouseleave', () => {
            hoverStateSetter(false);
            // Smoothly animate back to fully assembled (frame index 0)
            targetFrameSetter(0);
        });

        // Mobile Dragging support
        card.addEventListener('touchstart', (e) => {
            hoverStateSetter(true);
            isDragging = true;
            startX = e.touches[0].clientX;
        }, { passive: true });

        card.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            const pct = getScrubFraction(e.touches[0].clientX);
            const frameIdx = Math.floor(pct * (FRAME_COUNT_SUB - 1));
            targetFrameSetter(frameIdx);
        }, { passive: true });

        card.addEventListener('touchend', () => {
            isDragging = false;
            hoverStateSetter(false);
            targetFrameSetter(0);
        });
    }

    // Set up card scrubbing mechanisms
    setupScrubCard(
        cardGpu, canvasGpu, ctxGpu, imagesGpu,
        (hovering) => { isHoveringGpu = hovering; },
        (idx) => { gpuTargetFrame = idx; }
    );

    setupScrubCard(
        cardSpeakers, canvasSpeakers, ctxSpeakers, imagesSpeakers,
        (hovering) => { isHoveringSpeakers = hovering; },
        (idx) => { speakersTargetFrame = idx; }
    );

    // -------------------------------------------------------------------------
    // 7. PHYSICS INTERPOLATION & ANIMATION LOOP
    // -------------------------------------------------------------------------
    let scrollVelocity = 0;
    let lastScrollY = window.scrollY;

    function animate() {
        // Measure scroll velocity and modulate the continuous Web Audio atmospheric hum
        const currentScrollY = window.scrollY;
        scrollVelocity = Math.abs(currentScrollY - lastScrollY) * 0.08;
        lastScrollY = currentScrollY;

        // Smooth decay scroll velocity
        scrollVelocity *= 0.95;

        // Modulate high-fidelity video scroll soundtrack
        if (audioCtx && !mainMute && isAudioTracksReady) {
            if (mainAudioGain && mainAudioSource) {
                // Rev main loop volume with scroll speed (from 0.02 base to 0.18 max)
                const targetVolume = 0.02 + Math.min(0.16, scrollVelocity * 0.02);
                mainAudioGain.gain.setTargetAtTime(targetVolume, audioCtx.currentTime, 0.1);

                // Shift playback rate pitch up dynamically (from 1.0 to 1.18 max) to represent high turbine velocity
                const targetPitch = 1.0 + Math.min(0.18, scrollVelocity * 0.015);
                mainAudioSource.playbackRate.setTargetAtTime(targetPitch, audioCtx.currentTime, 0.15);
            }
            
            // Modulate secondary card hover soundtracks
            if (gpuAudioGain) {
                const targetGpuVol = isHoveringGpu ? 0.18 : 0.0;
                gpuAudioGain.gain.setTargetAtTime(targetGpuVol, audioCtx.currentTime, 0.15);
            }
            if (speakersAudioGain) {
                const targetSpkVol = isHoveringSpeakers ? 0.18 : 0.0;
                speakersAudioGain.gain.setTargetAtTime(targetSpkVol, audioCtx.currentTime, 0.15);
            }
        }

        // A. Smooth interpolate main laptop canvas frame
        const deltaMain = targetFrame - currentFrame;
        if (Math.abs(deltaMain) > 0.01) {
            currentFrame += deltaMain * lerpFactor;
            
            // Map float frame index safely to preloaded image array
            const frameIndex = Math.min(FRAME_COUNT_MAIN - 1, Math.max(0, Math.round(currentFrame) - 1));
            drawFrame(ctxMain, imagesMain[frameIndex]);
        }

        // B. Smooth interpolate secondary GPU scrub canvas
        const gpuDelta = gpuTargetFrame - gpuCurrentFrame;
        if (Math.abs(gpuDelta) > 0.05) {
            gpuCurrentFrame += gpuDelta * 0.12; // Slightly snappier transition for scrub card
            const frameIndex = Math.min(FRAME_COUNT_SUB - 1, Math.max(0, Math.round(gpuCurrentFrame)));
            drawFrame(ctxGpu, imagesGpu[frameIndex]);

            // Granular buzz clicking sounds on card scrubbing
            if (isHoveringGpu && Math.random() < 0.35) {
                playScrubSound();
            }
        }

        // C. Smooth interpolate secondary Speakers scrub canvas
        const speakersDelta = speakersTargetFrame - speakersCurrentFrame;
        if (Math.abs(speakersDelta) > 0.05) {
            speakersCurrentFrame += speakersDelta * 0.12;
            const frameIndex = Math.min(FRAME_COUNT_SUB - 1, Math.max(0, Math.round(speakersCurrentFrame)));
            drawFrame(ctxSpeakers, imagesSpeakers[frameIndex]);

            // Granular buzz clicking sounds on card scrubbing
            if (isHoveringSpeakers && Math.random() < 0.35) {
                playScrubSound();
            }
        }

        requestAnimationFrame(animate);
    }

    // -------------------------------------------------------------------------
    // 8. EVENT LISTENERS
    // -------------------------------------------------------------------------
    window.addEventListener('resize', () => {
        resizeCanvas(canvasMain, ctxMain);
        resizeCanvas(canvasGpu, ctxGpu);
        resizeCanvas(canvasSpeakers, ctxSpeakers);
        
        // Redraw current frames on resize
        const mainIdx = Math.min(imagesMain.length - 1, Math.max(0, Math.round(currentFrame) - 1));
        drawFrame(ctxMain, imagesMain[mainIdx]);
        
        const gpuIdx = Math.min(imagesGpu.length - 1, Math.max(0, Math.round(gpuCurrentFrame)));
        drawFrame(ctxGpu, imagesGpu[gpuIdx]);
        
        const speakersIdx = Math.min(imagesSpeakers.length - 1, Math.max(0, Math.round(speakersCurrentFrame)));
        drawFrame(ctxSpeakers, imagesSpeakers[speakersIdx]);
    });

    // =========================================================================
    // 9. TECHNICAL DICTIONARY LOGGING ENGINE
    // =========================================================================
    const consoleLogContainer = document.getElementById('hud-console-log');
    
    function appendHudConsoleLog(text) {
        if (!consoleLogContainer) return;
        
        const line = document.createElement('div');
        line.className = 'hud-log-line';
        line.textContent = text;
        consoleLogContainer.appendChild(line);
        
        // Keep logs capped at 15 lines for optimal rendering speed and clean HUD panels
        while (consoleLogContainer.children.length > 15) {
            consoleLogContainer.removeChild(consoleLogContainer.firstChild);
        }
        
        // Auto scroll terminal log smoothly
        consoleLogContainer.scrollTop = consoleLogContainer.scrollHeight;
    }

    // Comprehensive list of tactical mock system checks to keep the diagnostic terminal dynamic
    const diagnosticLogs = [
        "[SYS] RESILIENCE LEVEL CHECK: MIL-STD-810H CERTIFIED",
        "[SYS] CHASSIS FLEX COEFFICIENT: 0.02% (NOMINAL)",
        "[THERMAL] ARC FLOW RATE: 42.8 CFM (NOMINAL)",
        "[THERMAL] LIQUID METAL CORE INTERACTION: OPTIMAL",
        "[THERMAL] FAN VIBRATION DAMPER STATE: STABLE",
        "[GPU] TENSOR CORES STATE: IDLE DIRECTIVE ACTIVE",
        "[GPU] ADA LOVELACE CLOCK SPEED: 2155 MHz",
        "[GPU] REAL-TIME RAY TRACING PIPELINE: ARMED",
        "[AUDIO] DOLBY ATMOS SPATIAL DRIVERS: CALIBRATED",
        "[AUDIO] TWO-WAY AI NOISE CANCELATION: NOMINAL",
        "[SYS] BATTERY DISCHARGE DEVIATION: 0.00% (STABLE)",
        "[SYS] PCIE® GEN 4 DATA LANE THROUGHPUT: 7.8 GB/s",
        "[SYS] AMD RYZEN™ CORE TEMP REGULATION: STEADY",
        "[SYS] VOLTAGE REGULATOR MODULE HEAT SPREADER: NOMINAL",
        "[SYS] ARC FLOW FAN DUST-TUNNEL CLEARANCE: 100%",
        "[DISPLAY] 165Hz MATRIX SCAN FREQUENCY: SYNCED",
        "[SYS] LIQUID METAL THERMAL CONDUCTANCE: NOMINAL",
        "[THERMAL] BACK-PLATE INTENSITY PROJECTIONS: NOMINAL"
    ];

    // Periodically feed active military system diagnostics every 2.6 seconds
    setInterval(() => {
        const randomLog = diagnosticLogs[Math.floor(Math.random() * diagnosticLogs.length)];
        appendHudConsoleLog(randomLog);
    }, 2600);

    // =========================================================================
    // 10. REAL-TIME SENSOR JITTER ENGINE (SCROLL IDLE ATMOSPHERE)
    // =========================================================================
    function runSensorJitter() {
        setInterval(() => {
            const rect = scrollyContainer.getBoundingClientRect();
            const totalScrollableHeight = rect.height - window.innerHeight;
            const scrollFraction = -rect.top / totalScrollableHeight;
            const progress = Math.max(0, Math.min(1, scrollFraction));
            
            let targetBaseTemp = 48;
            let targetBaseFan = 1200;

            if (progress <= 0.15) {
                targetBaseTemp = 48; targetBaseFan = 1200;
            } else if (progress <= 0.45) {
                targetBaseTemp = 58; targetBaseFan = 3200;
            } else if (progress <= 0.70) {
                targetBaseTemp = 68; targetBaseFan = 5800;
            } else if (progress <= 0.85) {
                targetBaseTemp = 72; targetBaseFan = 5400;
            } else {
                targetBaseTemp = 52; targetBaseFan = 2200;
            }

            // Fluctuating noise wiggle (idle vibration)
            const tempNoise = (Math.random() - 0.5) * 1.6;
            const fanNoise = Math.round((Math.random() - 0.5) * 80);

            const finalTemp = Math.round(targetBaseTemp + tempNoise);
            const finalFan = Math.round(targetBaseFan + fanNoise);

            const gpuTempText = document.getElementById('hud-gpu-temp');
            const gpuBar = document.getElementById('hud-gpu-bar');
            const fanSpeedText = document.getElementById('hud-fan-speed');
            const fanBar = document.getElementById('hud-fan-bar');

            if (gpuTempText && gpuBar && fanSpeedText && fanBar) {
                gpuTempText.textContent = `${finalTemp}°C`;
                gpuBar.style.width = `${Math.max(10, Math.min(100, finalTemp))}%`;
                
                fanSpeedText.textContent = `${finalFan} RPM`;
                fanBar.style.width = `${Math.max(10, Math.min(100, (finalFan / 6000) * 100))}%`;
            }
        }, 1300);
    }
    
    // Fire up sensory jitter monitoring
    runSensorJitter();

    // =========================================================================
    // 11. MOUSE TARGET LOCK COORDINATES & DYNAMIC RADIAL LIGHTING
    // =========================================================================
    const mouseXSpan = document.getElementById('mouse-x');
    const mouseYSpan = document.getElementById('mouse-y');
    const stickyWrapper = document.querySelector('.sticky-canvas-wrapper');
    const radialGlow = document.querySelector('.radial-glow');

    if (stickyWrapper) {
        stickyWrapper.addEventListener('mousemove', (e) => {
            const rect = stickyWrapper.getBoundingClientRect();
            const x = Math.round(e.clientX - rect.left);
            const y = Math.round(e.clientY - rect.top);
            
            if (mouseXSpan && mouseYSpan) {
                mouseXSpan.textContent = String(x).padStart(3, '0');
                mouseYSpan.textContent = String(y).padStart(3, '0');
            }

            // Shift ambient spotlight radial glow source in sync with cursor coordinate
            if (radialGlow) {
                const xPct = (x / rect.width) * 100;
                const yPct = (y / rect.height) * 100;
                radialGlow.style.left = `${xPct}%`;
                radialGlow.style.top = `${yPct}%`;
            }
        });
    }

    // =========================================================================
    // 12. FLOATING STRUCTURAL ENGINEERING HOTSPOTS
    // =========================================================================
    const hotspotsGroup = document.getElementById('hotspots-group');
    const hsHinge = document.getElementById('hotspot-hinge');
    const hsCooling = document.getElementById('hotspot-cooling');
    const hsGpu = document.getElementById('hotspot-gpu');

    function updateHotspotsVisibility(progress) {
        if (!hotspotsGroup) return;
        
        // Show hotspots overlay container during disassembly stages
        if (progress >= 0.15 && progress <= 0.85) {
            hotspotsGroup.classList.add('active');
        } else {
            hotspotsGroup.classList.remove('active');
        }

        // Hotspot Hinge: display during early engineering stage (15% - 40%)
        if (progress >= 0.15 && progress <= 0.40) {
            if (hsHinge) hsHinge.classList.add('active');
        } else {
            if (hsHinge) hsHinge.classList.remove('active');
        }

        // Hotspot Cooling: display during full disassembly cooling stage (40% - 68%)
        if (progress >= 0.40 && progress <= 0.68) {
            if (hsCooling) hsCooling.classList.add('active');
        } else {
            if (hsCooling) hsCooling.classList.remove('active');
        }

        // Hotspot GPU: display during core performance showcase stage (68% - 85%)
        if (progress >= 0.68 && progress <= 0.85) {
            if (hsGpu) hsGpu.classList.add('active');
        } else {
            if (hsGpu) hsGpu.classList.remove('active');
        }
    }

    // =========================================================================
    // 13. AUTOPILOT CINEMATIC AUTOMATED RUN ENGINE
    // =========================================================================
    let isAutoplayRunning = false;
    const autoRunBtn = document.getElementById('nav-auto-run');

    function startAutoplay() {
        if (isAutoplayRunning) return;
        isAutoplayRunning = true;
        autoRunBtn.classList.add('active');
        autoRunBtn.textContent = "[STOP RUN]";
        appendHudConsoleLog("[SYS] AUTOPILOT CINEMATIC SHOWCASE LAUNCHED...");
        
        // Soft synth tone on launch
        playClickSound(800, 0.15);

        const rect = scrollyContainer.getBoundingClientRect();
        const totalScrollableHeight = rect.height - window.innerHeight;
        
        // Safe starting scroll offset
        const startScrollY = window.scrollY + rect.top;
        let progress = 0;
        const speed = 0.0015; // Extremely smooth speed trajectory

        function step() {
            if (!isAutoplayRunning) return;
            progress += speed;
            
            if (progress >= 1) {
                progress = 1;
                stopAutoplay();
                appendHudConsoleLog("[SYS] AUTOPILOT SHOWCASE COMPLETE.");
                playClickSound(400, 0.3);
            } else {
                window.scrollTo(0, startScrollY + (progress * totalScrollableHeight));
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    function stopAutoplay() {
        if (!isAutoplayRunning) return;
        isAutoplayRunning = false;
        autoRunBtn.classList.remove('active');
        autoRunBtn.textContent = "[AUTOPILOT]";
        appendHudConsoleLog("[SYS] AUTOPILOT SHUTDOWN. CONTROL RELEASED.");
        playClickSound(600, 0.1);
    }

    if (autoRunBtn) {
        autoRunBtn.addEventListener('click', () => {
            if (isAutoplayRunning) {
                stopAutoplay();
            } else {
                startAutoplay();
            }
        });
    }

    // Support Spacebar trigger inside the scrolly section
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            const heroRect = scrollyContainer.getBoundingClientRect();
            // Verify user is looking at the scrolly section before absorbing key
            if (heroRect.bottom > 0 && heroRect.top < window.innerHeight) {
                e.preventDefault();
                if (isAutoplayRunning) stopAutoplay();
                else startAutoplay();
            }
        }
    });

    // =========================================================================
    // 14. MULTI-COLOR HUD STYLE THEME SWITCHER
    // =========================================================================
    const themeButtons = document.querySelectorAll('.theme-btn');
    themeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const newTheme = btn.getAttribute('data-theme');
            
            // Remove existing color classes
            document.body.classList.remove('theme-yellow', 'theme-green', 'theme-cyan');
            document.body.classList.add(`theme-${newTheme}`);
            
            themeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            appendHudConsoleLog(`[SYS] PALETTE CONFIGURATION SWAPPED: ${newTheme.toUpperCase()}`);
            playClickSound(1000, 0.08);
        });
    });

    // =========================================================================
    // 15. HIGH-FIDELITY VIDEO-EXTRACTED AUDIO TELEMETRY ENGINE
    // =========================================================================
    let audioCtx = null;
    let mainMute = true; // Respect default mute policy

    let mainAudioBuffer = null;
    let gpuAudioBuffer = null;
    let speakersAudioBuffer = null;

    let mainAudioSource = null;
    let mainAudioGain = null;

    let gpuAudioSource = null;
    let gpuAudioGain = null;

    let speakersAudioSource = null;
    let speakersAudioGain = null;

    let audioAnalyzer = null;
    let analyzerData = null;
    let isAudioTracksLoading = false;
    let isAudioTracksReady = false;

    function initAudio() {
        if (audioCtx) return;
        
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContextClass();
            
            audioAnalyzer = audioCtx.createAnalyser();
            audioAnalyzer.fftSize = 64; // High response rate for spectrum HUD bars
            analyzerData = new Uint8Array(audioAnalyzer.frequencyBinCount);
            audioAnalyzer.connect(audioCtx.destination);

            // Create Gain Nodes
            mainAudioGain = audioCtx.createGain();
            mainAudioGain.gain.setValueAtTime(0, audioCtx.currentTime); // Silence by default
            mainAudioGain.connect(audioAnalyzer);

            gpuAudioGain = audioCtx.createGain();
            gpuAudioGain.gain.setValueAtTime(0, audioCtx.currentTime); // Silence by default
            gpuAudioGain.connect(audioAnalyzer);

            speakersAudioGain = audioCtx.createGain();
            speakersAudioGain.gain.setValueAtTime(0, audioCtx.currentTime); // Silence by default
            speakersAudioGain.connect(audioAnalyzer);

            // Start drawing canvas frequency spectrum
            drawAudioSpectrum();
            
            // Asynchronously load high-fidelity audio tracks from the saved video files
            loadTelemetrySoundtracks();
        } catch (e) {
            console.error("Web Audio fail", e);
        }
    }

    function loadTelemetrySoundtracks() {
        if (isAudioTracksLoading) return;
        isAudioTracksLoading = true;

        appendHudConsoleLog("[AUDIO] DECODING COCKPIT TELEMETRY SOUNDTRACKS...");

        const tracks = [
            { url: 'Gaming_laptop_disassembled_inter._202605312322.mp4', name: 'MAIN_SCROLL' },
            { url: 'NVIDIA_GPU_chip_disassembles_202605312152.mp4', name: 'GPU_CORE' },
            { url: 'Laptop_speakers_disassembling_in._202605312152.mp4', name: 'AUDIO_DRIVERS' }
        ];

        let loadedCount = 0;

        tracks.forEach(track => {
            fetch(track.url)
                .then(res => {
                    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
                    return res.arrayBuffer();
                })
                .then(arrayBuffer => audioCtx.decodeAudioData(arrayBuffer))
                .then(audioBuffer => {
                    if (track.name === 'MAIN_SCROLL') {
                        mainAudioBuffer = audioBuffer;
                        mainAudioSource = playLoopingTelemetryBuffer(mainAudioBuffer, mainAudioGain);
                    } else if (track.name === 'GPU_CORE') {
                        gpuAudioBuffer = audioBuffer;
                        gpuAudioSource = playLoopingTelemetryBuffer(gpuAudioBuffer, gpuAudioGain);
                    } else if (track.name === 'AUDIO_DRIVERS') {
                        speakersAudioBuffer = audioBuffer;
                        speakersAudioSource = playLoopingTelemetryBuffer(speakersAudioBuffer, speakersAudioGain);
                    }

                    loadedCount++;
                    appendHudConsoleLog(`[AUDIO] TRACK LOADED: ${track.name}`);

                    if (loadedCount === tracks.length) {
                        isAudioTracksReady = true;
                        appendHudConsoleLog("[AUDIO] TELEMETRY SOUNDTRACKS LOCKED & ARMED.");
                        // Play base volume if unmuted
                        if (!mainMute) {
                            mainAudioGain.gain.setTargetAtTime(0.02, audioCtx.currentTime, 0.2);
                        }
                    }
                })
                .catch(err => {
                    console.error(`Failed to load audio for ${track.name}:`, err);
                    appendHudConsoleLog(`[AUDIO_WARN] FALLING BACK ON RAW TELEMETRY`);
                });
        });
    }

    function playLoopingTelemetryBuffer(buffer, gainNode) {
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gainNode);
        source.start(0);
        return source;
    }

    function playClickSound(frequency, duration) {
        if (mainMute || !audioCtx) return;
        
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = 'sine';
            // Sweep sweep down instantly to represent crisp clicking
            osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(frequency * 0.35, audioCtx.currentTime + duration);

            gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

            osc.connect(gain);
            gain.connect(audioAnalyzer);
            
            osc.start(0);
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {}
    }

    function playScrubSound() {
        if (mainMute || !audioCtx) return;
        // Granular haptic clicks
        playClickSound(850 + Math.random() * 250, 0.012);
    }

    function playGlitchSound() {
        if (mainMute || !audioCtx) return;
        
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140, audioCtx.currentTime);
            osc.frequency.linearRampToValueAtTime(550, audioCtx.currentTime + 0.15);
            osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + 0.3);

            gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);

            osc.connect(gain);
            gain.connect(audioAnalyzer);

            osc.start(0);
            osc.stop(audioCtx.currentTime + 0.3);
        } catch(e) {}
    }

    // Toggle sound action
    const soundToggle = document.getElementById('sound-toggle');
    const soundLabel = document.getElementById('sound-label');

    if (soundToggle && soundLabel) {
        soundToggle.addEventListener('click', () => {
            initAudio(); // Initialize on user touch event

            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            mainMute = !mainMute;

            if (mainMute) {
                soundToggle.classList.remove('unmuted');
                soundLabel.textContent = "MUTED";
                
                // Mute all video gains instantly
                if (mainAudioGain) mainAudioGain.gain.setValueAtTime(0, audioCtx.currentTime);
                if (gpuAudioGain) gpuAudioGain.gain.setValueAtTime(0, audioCtx.currentTime);
                if (speakersAudioGain) speakersAudioGain.gain.setValueAtTime(0, audioCtx.currentTime);

                appendHudConsoleLog("[AUDIO] TELEMETRY DISCONNECTED.");
            } else {
                soundToggle.classList.add('unmuted');
                soundLabel.textContent = "UNMUTED";

                // Unmute main base hum if tracks are loaded
                if (mainAudioGain && isAudioTracksReady) {
                    mainAudioGain.gain.setTargetAtTime(0.02, audioCtx.currentTime, 0.25);
                }

                appendHudConsoleLog("[AUDIO] TELEMETRY BROADCAST LIVE.");
                playClickSound(1000, 0.15);
            }
        });
    }

    // =========================================================================
    // 16. AUDIO SPECTRUM HUD DRAWING LOOP
    // =========================================================================
    const spectrumCanvas = document.getElementById('audio-spectrum');
    let spectrumCtx = null;
    if (spectrumCanvas) {
        spectrumCtx = spectrumCanvas.getContext('2d');
    }

    function drawAudioSpectrum() {
        if (!spectrumCanvas || !spectrumCtx || !audioAnalyzer) return;

        requestAnimationFrame(drawAudioSpectrum);

        const width = spectrumCanvas.width;
        const height = spectrumCanvas.height;

        spectrumCtx.clearRect(0, 0, width, height);
        
        // Fetch audio frequencies
        audioAnalyzer.getByteFrequencyData(analyzerData);

        const barCount = 10;
        const barWidth = width / barCount - 1;

        // Fetch active theme accent color dynamically
        spectrumCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--color-accent').trim() || '#FFD700';

        for (let i = 0; i < barCount; i++) {
            let value = analyzerData[i];
            
            // Draw flat lines when muted
            if (mainMute) {
                value = 0;
            }

            const scale = value / 255;
            const barHeight = Math.max(1, scale * height);
            const x = i * (barWidth + 1);
            const y = height - barHeight;

            spectrumCtx.fillRect(x, y, barWidth, barHeight);
        }
    }

    // =========================================================================
    // 17. AUTOMATED TELEMETRY HOVER AUDIO CLICKS
    // =========================================================================
    function setupMechanicalClickTriggers() {
        // Capture all interactive targets including newly added buttons
        const interactiveElements = document.querySelectorAll('a, button, .scrub-card, .hud-hotspot, .theme-btn, .kbd-preset-btn, .game-btn, .kbd-key');
        interactiveElements.forEach(el => {
            el.addEventListener('mouseenter', () => {
                if (el.classList.contains('nav-auto-run-btn') || el.classList.contains('theme-btn')) {
                    playClickSound(1400, 0.012);
                } else if (el.classList.contains('kbd-key')) {
                    // Hovering keyboard keys triggers ultra snappy low click
                    playClickSound(1600, 0.006);
                } else {
                    playClickSound(1100, 0.01);
                }
            });
            el.addEventListener('mousedown', () => {
                playClickSound(800, 0.05);
            });
        });
    }

    // Delayed trigger to give elements ample loading time
    setTimeout(setupMechanicalClickTriggers, 800);

    // =========================================================================
    // 18. INTERACTIVE AURA RGB KEYBOARD ENGINE
    // =========================================================================
    let kbdPreset = 'rainbow'; // rainbow, breathing, pulse, custom
    let kbdCycleOffset = 0;
    let kbdAnimationLoop = null;

    const keyboardKeys = document.querySelectorAll('.kbd-key');
    const kbdPresetButtons = document.querySelectorAll('.kbd-preset-btn');
    const kbdColorPickerRow = document.getElementById('kbd-color-picker-row');
    const kbdHueSlider = document.getElementById('kbd-hue-slider');
    const kbdPickerPreview = document.getElementById('kbd-picker-preview');

    function updateKeyboardBacklight() {
        if (kbdAnimationLoop) cancelAnimationFrame(kbdAnimationLoop);

        function run() {
            if (kbdPreset === 'rainbow') {
                kbdCycleOffset = (kbdCycleOffset + 1.2) % 360;
                keyboardKeys.forEach(key => {
                    const row = parseInt(key.parentNode.getAttribute('data-row') || 0);
                    const keyHue = (kbdCycleOffset + (row * 35)) % 360;
                    key.style.fill = `hsla(${keyHue}, 100%, 50%, 0.18)`;
                    key.style.stroke = `hsl(${keyHue}, 100%, 50%)`;
                    key.style.filter = `drop-shadow(0 0 3px hsl(${keyHue}, 100%, 50%))`;
                });
            } else if (kbdPreset === 'breathing') {
                kbdCycleOffset = (kbdCycleOffset + 0.035) % (Math.PI * 2);
                const opacity = 0.05 + (Math.sin(kbdCycleOffset) + 1) / 2 * 0.65;
                const accentColor = getComputedStyle(document.body).getPropertyValue('--color-accent').trim() || '#FFD700';
                const accentRgb = getComputedStyle(document.body).getPropertyValue('--color-accent-rgb').trim() || '255, 215, 0';

                keyboardKeys.forEach(key => {
                    key.style.fill = `rgba(${accentRgb}, ${opacity * 0.25})`;
                    key.style.stroke = accentColor;
                    key.style.filter = `drop-shadow(0 0 4px rgba(${accentRgb}, ${opacity}))`;
                });
            } else if (kbdPreset === 'pulse') {
                kbdCycleOffset = (kbdCycleOffset + 12) % 1000;
                keyboardKeys.forEach(key => {
                    const x = parseFloat(key.getAttribute('x') || 0);
                    const distance = Math.abs(x - kbdCycleOffset);
                    let opacity = 0.05;
                    if (distance < 120) {
                        opacity = 0.05 + (1 - (distance / 120)) * 0.75;
                    }
                    const accentColor = getComputedStyle(document.body).getPropertyValue('--color-accent').trim() || '#FFD700';
                    const accentRgb = getComputedStyle(document.body).getPropertyValue('--color-accent-rgb').trim() || '255, 215, 0';

                    key.style.fill = `rgba(${accentRgb}, ${opacity * 0.25})`;
                    key.style.stroke = accentColor;
                    key.style.filter = `drop-shadow(0 0 4px rgba(${accentRgb}, ${opacity}))`;
                });
            } else if (kbdPreset === 'custom') {
                const hue = kbdHueSlider.value;
                keyboardKeys.forEach(key => {
                    key.style.fill = `hsla(${hue}, 100%, 50%, 0.18)`;
                    key.style.stroke = `hsl(${hue}, 100%, 50%)`;
                    key.style.filter = `drop-shadow(0 0 4px hsl(${hue}, 100%, 50%))`;
                });
            }

            kbdAnimationLoop = requestAnimationFrame(run);
        }
        run();
    }

    // Connect preset buttons
    kbdPresetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = btn.getAttribute('data-preset');
            kbdPreset = preset;
            
            kbdPresetButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (preset === 'custom') {
                kbdColorPickerRow.style.display = 'flex';
            } else {
                kbdColorPickerRow.style.display = 'none';
            }

            appendHudConsoleLog(`[AURA] KEYBOARD PRESET TRIGGERED: ${preset.toUpperCase()}`);
            playClickSound(1200, 0.1);
            updateKeyboardBacklight();
        });
    });

    // Custom spectrum slider Picker
    if (kbdHueSlider) {
        kbdHueSlider.addEventListener('input', () => {
            const hue = kbdHueSlider.value;
            kbdPickerPreview.style.backgroundColor = `hsl(${hue}, 100%, 50%)`;
            
            // Satisfying clicking buzz while sliding Hues
            if (Math.random() < 0.18) {
                playClickSound(800 + (hue * 2), 0.01);
            }
        });
    }

    // Initial keyboard backlight trigger
    updateKeyboardBacklight();

    // =========================================================================
    // 19. DYNAMIC GAME BENCHMARK TELEMETRY DASHBOARD
    // =========================================================================
    const gameButtons = document.querySelectorAll('.game-btn');
    const gaugeArc = document.getElementById('gauge-arc');
    const gaugeNeedle = document.getElementById('gauge-needle');
    const benchFpsVal = document.getElementById('bench-fps');

    const benchGpuName = document.getElementById('bench-gpu-name');
    const benchRes = document.getElementById('bench-res');
    const benchDlss = document.getElementById('bench-dlss');
    const benchRayrecon = document.getElementById('bench-rayrecon');
    const benchFramegen = document.getElementById('bench-framegen');
    const benchThermals = document.getElementById('bench-thermals');

    const gameStats = {
        cyberpunk: {
            fps: 118, maxFps: 150,
            gpu: "NVIDIA® GeForce RTX™ 4070 Laptop GPU (140W max TGP)",
            res: "2.5K WQXGA (2560x1600) / ULTRA Ray Tracing preset",
            dlss: "DLSS 3.5 ACTIVE", rayrecon: "ENABLED", framegen: "ACTIVE",
            thermals: "48 CFM Arc Flow Fans / Vapor Chamber 8-Pipe cooling"
        },
        alanwake: {
            fps: 88, maxFps: 120,
            gpu: "NVIDIA® GeForce RTX™ 4070 Laptop GPU (140W max TGP)",
            res: "2.5K WQXGA (2560x1600) / Path Tracing preset",
            dlss: "DLSS 3.5 ACTIVE", rayrecon: "ENABLED", framegen: "ACTIVE",
            thermals: "52 CFM Airflow / liquid metal core 100% capacity"
        },
        valorant: {
            fps: 395, maxFps: 450,
            gpu: "NVIDIA® GeForce RTX™ 4070 Laptop GPU (95W TGP active)",
            res: "2.5K WQXGA (2560x1600) / COMPETITIVE Max preset",
            dlss: "DISABLED (NOT REQUIRED)", rayrecon: "OFF", framegen: "OFF",
            thermals: "28 CFM Airflow / CPU Temp 62°C Nominal"
        },
        cs2: {
            fps: 312, maxFps: 400,
            gpu: "NVIDIA® GeForce RTX™ 4070 Laptop GPU (110W TGP active)",
            res: "2.5K WQXGA (2560x1600) / COMPETITIVE Max preset",
            dlss: "DISABLED (NOT REQUIRED)", rayrecon: "OFF", framegen: "OFF",
            thermals: "32 CFM Airflow / CPU Temp 66°C Nominal"
        }
    };

    let benchTimer = null;

    function runBenchmarkScan(gameKey) {
        if (benchTimer) cancelAnimationFrame(benchTimer);

        const stats = gameStats[gameKey];
        if (!stats) return;

        appendHudConsoleLog(`[BENCHMARK] LAUNCHING SPEEDOMETER TELEMETRY FOR: ${gameKey.toUpperCase()}`);
        
        // Heavy sonar swept tone on launch
        playClickSound(220, 0.45);
        playGlitchSound();

        let currentFps = 0;
        const targetFps = stats.fps;
        const duration = 1200; // 1.2 seconds sweep
        const start = performance.now();

        function updateBench() {
            const elapsed = performance.now() - start;
            const progress = Math.min(1, elapsed / duration);
            
            // Cubic easing out
            const easedProg = 1 - Math.pow(1 - progress, 3);
            currentFps = Math.round(easedProg * targetFps);
            
            if (benchFpsVal) benchFpsVal.textContent = currentFps;

            // Needle calculations
            const scale = currentFps / stats.maxFps;
            const angle = -135 + (270 * scale);
            if (gaugeNeedle) gaugeNeedle.style.transform = `rotate(${angle}deg)`;

            // Arc calculations
            const dashOffset = 534 - (534 * scale * 0.75);
            if (gaugeArc) gaugeArc.style.strokeDashoffset = dashOffset;

            // Speedy clicks as gauge needle climbs
            if (Math.random() < 0.15) {
                playClickSound(300 + (currentFps * 1.5), 0.01);
            }

            if (progress < 1) {
                benchTimer = requestAnimationFrame(updateBench);
            } else {
                // Load details at completion
                if (benchGpuName) benchGpuName.textContent = stats.gpu;
                if (benchRes) benchRes.textContent = stats.res;
                
                if (benchDlss) {
                     benchDlss.textContent = stats.dlss;
                     if (stats.dlss.includes("ACTIVE")) benchDlss.classList.add('active');
                     else benchDlss.classList.remove('active');
                }
                
                if (benchRayrecon) {
                     benchRayrecon.textContent = stats.rayrecon;
                     if (stats.rayrecon === "ENABLED") benchRayrecon.classList.add('active');
                     else benchRayrecon.classList.remove('active');
                }

                if (benchFramegen) {
                     benchFramegen.textContent = stats.framegen;
                     if (stats.framegen === "ACTIVE") benchFramegen.classList.add('active');
                     else benchFramegen.classList.remove('active');
                }

                if (benchThermals) benchThermals.textContent = stats.thermals;
                
                appendHudConsoleLog(`[BENCHMARK] SPEEDOMETER LOCKED. NOMINAL FPS STABLE: ${targetFps}`);
            }
        }
        
        benchTimer = requestAnimationFrame(updateBench);
    }

    gameButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            gameButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const game = btn.getAttribute('data-game');
            runBenchmarkScan(game);
        });
    });

    // =========================================================================
    // 20. 3D CARD MOUSE-TILT PARALLAX PERSPECTIVE
    // =========================================================================
    function setupCardParallaxTilt() {
        const targetCards = document.querySelectorAll('.narrative-card, .scrub-card, .specs-table-card');
        
        targetCards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                const xc = rect.width / 2;
                const yc = rect.height / 2;
                
                // Tilt formula (+/- 8 degrees bounds)
                const rotateX = ((yc - y) / yc) * 8;
                const rotateY = ((x - xc) / xc) * 8;
                
                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
                card.style.boxShadow = `${-rotateY * 2.5}px ${rotateX * 2.5}px 35px rgba(0,0,0,0.8), 0 0 20px rgba(var(--color-accent-rgb), 0.02)`;
            });
            
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
                card.style.boxShadow = '';
            });
        });
    }
    
    setupCardParallaxTilt();

    // Web Audio scroll modulation is now handled directly inside the main animate() physics loop.
});
