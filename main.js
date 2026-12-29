(() => {
  const targetTime = Date.parse("2027-01-01T00:00:00+05:30");
  const countdownNodes = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
  };
  const countdownAnnouncement = document.getElementById("countdown-announcement");
  const celebrateButton = document.getElementById("celebrate-button");
  const soundToggle = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-label");
  const welcome = document.getElementById("welcome");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let newYearAnnounced = false;

  function updateCountdown() {
    const remaining = Math.max(0, targetTime - Date.now());
    const seconds = Math.floor(remaining / 1000);
    const values = {
      days: Math.floor(seconds / 86400),
      hours: Math.floor((seconds % 86400) / 3600),
      minutes: Math.floor((seconds % 3600) / 60),
      seconds: seconds % 60,
    };

    Object.entries(values).forEach(([unit, value]) => {
      countdownNodes[unit].textContent = String(value).padStart(2, "0");
    });

    if (remaining === 0 && !newYearAnnounced) {
      newYearAnnounced = true;
      countdownAnnouncement.textContent = "Happy New Year 2027!";
    }
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  let audioContext;
  let masterGain;
  let musicTimer;
  let musicStep = 0;
  let soundEnabled = false;
  const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 392];

  function playNote(frequency, startTime, duration, gainValue, waveform) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(gainValue, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.03);
  }

  function scheduleMusicStep() {
    if (!soundEnabled || !audioContext) return;
    const now = audioContext.currentTime;
    const note = melody[musicStep % melody.length];
    playNote(note, now, 0.45, 0.045, "sine");
    if (musicStep % 2 === 0) playNote(note / 2, now, 0.52, 0.025, "triangle");
    if (musicStep % 4 === 0) playNote(90, now, 0.11, 0.035, "sine");
    musicStep += 1;
  }

  async function toggleSound() {
    if (!audioContext) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        soundLabel.textContent = "SOUND UNAVAILABLE";
        soundToggle.disabled = true;
        return;
      }
      audioContext = new AudioContextConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.55;
      masterGain.connect(audioContext.destination);
    }

    if (soundEnabled) {
      soundEnabled = false;
      window.clearInterval(musicTimer);
      await masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
      soundLabel.textContent = "SOUND OFF";
      soundToggle.setAttribute("aria-pressed", "false");
      return;
    }

    await audioContext.resume();
    soundEnabled = true;
    masterGain.gain.setTargetAtTime(0.55, audioContext.currentTime, 0.08);
    scheduleMusicStep();
    musicTimer = window.setInterval(scheduleMusicStep, 500);
    soundLabel.textContent = "SOUND ON";
    soundToggle.setAttribute("aria-pressed", "true");
  }

  soundToggle.addEventListener("click", () => {
    toggleSound().catch((error) => {
      console.error("Could not start celebration audio.", error);
      soundLabel.textContent = "SOUND UNAVAILABLE";
      soundToggle.setAttribute("aria-pressed", "false");
    });
  });

  const THREE = window.THREE;
  if (!THREE) {
    console.error("Three.js did not load. Check your internet connection and reload.");
    celebrateButton.disabled = true;
    celebrateButton.title = "Three.js could not be loaded. Check your internet connection.";
    return;
  }

  const canvas = document.getElementById("celebration-canvas");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 5.5, 13.2);
  camera.lookAt(0, 1.4, -5);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  } catch (error) {
    console.error("WebGL is unavailable for the celebration effects.", error);
    celebrateButton.disabled = true;
    celebrateButton.title = "3D celebration effects are not available in this browser.";
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const moonlight = new THREE.DirectionalLight(0xffe7bd, 1.2);
  moonlight.position.set(-5, 10, 8);
  scene.add(moonlight);

  const fairyLights = new THREE.Group();
  scene.add(fairyLights);
  const bulbColors = [0xffc665, 0xff827e, 0xffefbd, 0x82e3d4];
  const bulbPositions = [];
  [-1, 1].forEach((side) => {
    const wirePoints = [];
    for (let i = 0; i <= 5; i += 1) {
      const x = side * (5.2 + i * 0.8);
      const y = -2.5 - Math.sin((i / 5) * Math.PI) * 0.4;
      wirePoints.push(new THREE.Vector3(x, y, -7.5));
      if (i > 0 && i < 5) bulbPositions.push(new THREE.Vector3(x, y - 0.08, -7.45));
    }
    fairyLights.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(wirePoints),
      new THREE.LineBasicMaterial({ color: 0xd8aa70, transparent: true, opacity: 0.72 }),
    ));
  });
  bulbPositions.forEach((position, index) => {
    const color = bulbColors[index % bulbColors.length];
    const material = new THREE.MeshBasicMaterial({ color, transparent: true });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), material);
    bulb.position.copy(position);
    bulb.userData.phase = index * 0.7;
    fairyLights.add(bulb);
    const glow = new THREE.PointLight(color, 0.55, 1.8);
    glow.position.copy(position);
    glow.userData.phase = bulb.userData.phase;
    fairyLights.add(glow);
  });

  const rangoli = new THREE.Group();
  rangoli.position.set(0, -5.8, -5.2);
  rangoli.scale.setScalar(1.25);
  rangoli.rotation.x = -Math.PI / 2;
  scene.add(rangoli);
  const rangoliCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 36),
    new THREE.MeshBasicMaterial({ color: 0xd59645, transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
  );
  rangoli.add(rangoliCore);
  [0.42, 0.68, 0.94].forEach((radius, ringIndex) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius, radius + 0.035, 48),
      new THREE.MeshBasicMaterial({
        color: [0xf5c568, 0xf2e0be, 0xd77862][ringIndex],
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    ring.position.z = 0.008 + ringIndex * 0.003;
    rangoli.add(ring);
  });
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 12),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xc75d55 : 0xf0c46c, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    petal.position.set(Math.cos(angle) * 0.68, Math.sin(angle) * 0.68, 0.01);
    rangoli.add(petal);
  }

  const isSmallScreen = window.matchMedia("(max-width: 620px)").matches;
  const confettiCount = isSmallScreen ? 60 : 115;
  const confettiGeometry = new THREE.BoxGeometry(0.075, 0.12, 0.025);
  const confettiMaterial = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.2 });
  const confetti = new THREE.InstancedMesh(confettiGeometry, confettiMaterial, confettiCount);
  const colors = [0xffcc70, 0xff7182, 0x7ee4cf, 0xcaa6ff, 0xf8eee0, 0x76b7f7];
  const dummy = new THREE.Object3D();
  const confettiParticles = [];
  for (let i = 0; i < confettiCount; i += 1) {
    const color = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);
    confetti.setColorAt(i, color);
    const particle = {
      x: (Math.random() - 0.5) * 27,
      y: Math.random() * 17 - 2,
      z: -1 - Math.random() * 16,
      speed: 0.7 + Math.random() * 1.6,
      spin: (Math.random() - 0.5) * 3,
      sway: Math.random() * Math.PI * 2,
      scale: 0.5 + Math.random() * 1.15,
    };
    confettiParticles.push(particle);
    dummy.position.set(particle.x, particle.y, particle.z);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.scale.setScalar(particle.scale);
    dummy.updateMatrix();
    confetti.setMatrixAt(i, dummy.matrix);
  }
  confetti.instanceMatrix.needsUpdate = true;
  scene.add(confetti);

  const starCount = isSmallScreen ? 160 : 280;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = (Math.random() - 0.5) * 47;
    starPositions[i * 3 + 1] = Math.random() * 20 - 1;
    starPositions[i * 3 + 2] = -2 - Math.random() * 29;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMaterial = new THREE.PointsMaterial({
    color: 0xffebce,
    size: 0.055,
    transparent: true,
    opacity: 0.58,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);

  const balloons = [];
  const balloonColors = [0xe86580, 0x72c7e2, 0xe4b85f, 0xb393e5];
  for (let i = 0; i < 4; i += 1) {
    const balloon = new THREE.Group();
    const balloonMaterial = new THREE.MeshStandardMaterial({
      color: balloonColors[i],
      roughness: 0.32,
      metalness: 0.08,
      emissive: balloonColors[i],
      emissiveIntensity: 0.2,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), balloonMaterial);
    orb.scale.set(0.79, 1, 0.76);
    balloon.add(orb);
    const string = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.34, 0), new THREE.Vector3(0.045, -0.68, 0.01), new THREE.Vector3(-0.02, -1.02, 0)]),
      new THREE.LineBasicMaterial({ color: 0xf3d8b2, transparent: true, opacity: 0.6 }),
    );
    balloon.add(string);
    balloon.position.set([-9.5, -6.7, 6.7, 9.5][i], 0.7 + (i % 2) * 1.1, -4 - (i % 2) * 1.3);
    balloon.userData.phase = i * 1.7;
    balloons.push(balloon);
    scene.add(balloon);
  }

  const fireworks = [];
  let lastAutomaticFirework = 0;
  let lastFrame = performance.now();
  let elapsedTime = 0;
  let animationFrame = 0;
  let animationRunning = false;
  const sparkCanvas = document.createElement("canvas");
  sparkCanvas.width = 32;
  sparkCanvas.height = 32;
  const sparkContext = sparkCanvas.getContext("2d");
  const sparkGradient = sparkContext.createRadialGradient(16, 16, 0, 16, 16, 16);
  sparkGradient.addColorStop(0, "rgba(255,255,255,1)");
  sparkGradient.addColorStop(0.22, "rgba(255,255,255,0.88)");
  sparkGradient.addColorStop(0.58, "rgba(255,255,255,0.22)");
  sparkGradient.addColorStop(1, "rgba(255,255,255,0)");
  sparkContext.fillStyle = sparkGradient;
  sparkContext.fillRect(0, 0, 32, 32);
  const sparkTexture = new THREE.CanvasTexture(sparkCanvas);

  function launchFirework(x, y, color, particleCount) {
    const count = particleCount || 78;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const pointColor = new THREE.Color(color || colors[Math.floor(Math.random() * colors.length)]);
    for (let i = 0; i < count; i += 1) {
      const direction = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 1.15,
      ).normalize();
      const speed = 1.8 + Math.random() * 3.8;
      velocities[i * 3] = direction.x * speed;
      velocities[i * 3 + 1] = direction.y * speed;
      velocities[i * 3 + 2] = direction.z * speed;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = -5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: pointColor,
      size: 0.25,
      map: sparkTexture,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);
    fireworks.push({ points, velocities, age: 0, life: 1.7 + Math.random() * 0.6 });
  }

  function burstAtScreenPoint(clientX, clientY) {
    const normalizedX = (clientX / window.innerWidth) * 2 - 1;
    const normalizedY = -(clientY / window.innerHeight) * 2 + 1;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(normalizedX, normalizedY), camera);
    const targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 5);
    const position = new THREE.Vector3();
    raycaster.ray.intersectPlane(targetPlane, position);
    launchFirework(position.x, Math.max(2, Math.min(12, position.y)), 0xffd27d, 92);
  }

  celebrateButton.addEventListener("click", () => {
    const positions = [
      [0, 7.7],
      [-5.1, 6.3],
      [5.3, 6.8],
      [-2.8, 9.1],
      [2.6, 9.3],
    ];
    positions.forEach(([x, y], index) => {
      window.setTimeout(() => launchFirework(x, y, colors[index % colors.length], 90), index * 170);
    });
    welcome.classList.remove("show");
    void welcome.offsetWidth;
    welcome.classList.add("show");
    if (soundEnabled) {
      const now = audioContext.currentTime;
      playNote(523.25, now, 0.14, 0.08, "triangle");
      playNote(783.99, now + 0.12, 0.26, 0.065, "sine");
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.button === 0) {
      burstAtScreenPoint(event.clientX, event.clientY);
    }
  });

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(width, height);
  }
  window.addEventListener("resize", resize, { passive: true });

  function animate(now) {
    if (!animationRunning) return;
    animationFrame = requestAnimationFrame(animate);
    const delta = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    elapsedTime += delta;

    confettiParticles.forEach((particle, index) => {
      particle.y -= particle.speed * delta;
      particle.x += Math.sin(elapsedTime * 1.3 + particle.sway) * delta * 0.32;
      if (particle.y < -4.8) {
        particle.y = 12 + Math.random() * 5;
        particle.x = (Math.random() - 0.5) * 27;
      }
      dummy.position.set(particle.x, particle.y, particle.z);
      dummy.rotation.set(elapsedTime * particle.spin, elapsedTime * particle.spin * 0.72, elapsedTime * particle.spin * 0.5);
      dummy.scale.set(particle.scale, particle.scale * (0.68 + Math.abs(Math.sin(elapsedTime * 4 + particle.sway)) * 0.48), particle.scale);
      dummy.updateMatrix();
      confetti.setMatrixAt(index, dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;

    balloons.forEach((balloon) => {
      balloon.position.y += Math.sin(elapsedTime * 0.72 + balloon.userData.phase) * delta * 0.2;
      balloon.position.x += Math.sin(elapsedTime * 0.42 + balloon.userData.phase) * delta * 0.12;
      balloon.rotation.z = Math.sin(elapsedTime * 0.65 + balloon.userData.phase) * 0.08;
    });

    fairyLights.children.forEach((element) => {
      if (element.userData.phase !== undefined) {
        const pulse = 0.62 + Math.sin(elapsedTime * 3 + element.userData.phase) * 0.33;
        if (element.isMesh) element.material.opacity = pulse;
        if (element.isLight) element.intensity = pulse;
      }
    });
    stars.rotation.y = Math.sin(elapsedTime * 0.035) * 0.025;
    camera.position.x = Math.sin(elapsedTime * 0.12) * (reducedMotion ? 0 : 0.22);
    camera.position.y = 5.5 + Math.sin(elapsedTime * 0.18) * (reducedMotion ? 0 : 0.1);
    camera.lookAt(0, 1.4, -5);

    for (let i = fireworks.length - 1; i >= 0; i -= 1) {
      const burst = fireworks[i];
      burst.age += delta;
      const positions = burst.points.geometry.attributes.position.array;
      for (let particle = 0; particle < burst.velocities.length / 3; particle += 1) {
        const offset = particle * 3;
        burst.velocities[offset + 1] -= delta * 1.4;
        positions[offset] += burst.velocities[offset] * delta;
        positions[offset + 1] += burst.velocities[offset + 1] * delta;
        positions[offset + 2] += burst.velocities[offset + 2] * delta;
      }
      burst.points.geometry.attributes.position.needsUpdate = true;
      burst.points.material.opacity = Math.max(0, 1 - burst.age / burst.life);
      if (burst.age >= burst.life) {
        scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        fireworks.splice(i, 1);
      }
    }

    if (!reducedMotion && now - lastAutomaticFirework > 1950 + Math.random() * 1900) {
      launchFirework((Math.random() - 0.5) * 17, 6 + Math.random() * 5);
      lastAutomaticFirework = now;
    }
    renderer.render(scene, camera);
  }

  function startAnimation() {
    if (animationRunning || document.hidden) return;
    animationRunning = true;
    lastFrame = performance.now();
    animationFrame = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    animationRunning = false;
    window.cancelAnimationFrame(animationFrame);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAnimation();
    else startAnimation();
  });
  startAnimation();
  window.setTimeout(() => welcome.classList.add("show"), 250);
  window.addEventListener("beforeunload", () => {
    stopAnimation();
    sparkTexture.dispose();
    starGeometry.dispose();
    starMaterial.dispose();
    confettiGeometry.dispose();
    confettiMaterial.dispose();
  }, { once: true });
})();
