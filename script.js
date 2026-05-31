import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* =========================================
   1. THREE.JS SCENE SETUP (MOBILE OPTIMIZED)
========================================= */
const canvasContainer = document.getElementById('canvas-container');
const scene = new THREE.Scene();
// Deep premium background fog
scene.fog = new THREE.FogExp2(0x0a0a0a, 0.015);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);

// MOBILE FIX: Pull camera back further on narrow screens so the models fit
if (window.innerWidth < 768) {
    camera.position.set(0, 2, 28); 
} else {
    camera.position.set(0, 2, 18);
}

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: window.innerWidth >= 768 });
renderer.setSize(window.innerWidth, window.innerHeight);

// PERFORMANCE FIX: Cap pixel ratio on mobile to save GPU, allow up to 2x on desktop
const pixelRatio = window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio, 2);
renderer.setPixelRatio(pixelRatio);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
canvasContainer.appendChild(renderer.domElement);

/* Lighting (Premium Blue Rim Light Setup) */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
scene.add(ambientLight);

const blueRimLight = new THREE.DirectionalLight(0x2563EB, 4);
blueRimLight.position.set(5, 5, -5);
scene.add(blueRimLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 1);
fillLight.position.set(-5, 0, 5);
scene.add(fillLight);

/* =========================================
   2. MODEL LOADING & ORBITING SETUP
========================================= */
const loader = new GLTFLoader();

let chairModel;
let toothModel;
let toolModel;

// Placeholder material in case GLB fails
const premiumMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x112244,
    roughness: 0.1,
    metalness: 0.5,
});

// 1. Load the Chair (Center)
loader.load(
    'models/chair.glb',
    (gltf) => {
        chairModel = gltf.scene;
        
        // Drastically reduce the scale
        chairModel.scale.set(0.15, 0.15, 0.15); 
        
        // Adjust the Y position so it doesn't sink out of view
        chairModel.position.set(0.5, -1, 0); 

        // Rotate it 90 degrees on the Y-axis
        chairModel.rotation.y = -Math.PI / 15;
        
        scene.add(chairModel);
    },
    undefined,
    (error) => {
        console.warn('Chair model not found, using fallback geometry.');
        const geom = new THREE.BoxGeometry(2, 3, 2);
        chairModel = new THREE.Mesh(geom, premiumMaterial);
        chairModel.scale.set(0.09, 0.09, 0.09);
        chairModel.position.set(0, -1, 0);
        scene.add(chairModel);
    }
);

// 2. Load the Tooth
loader.load(
    'models/tooth.glb',
    (gltf) => {
        toothModel = gltf.scene;
        toothModel.scale.set(0.4, 0.4, 0.4); // Adjust tooth size
        scene.add(toothModel);
    },
    undefined,
    (error) => {
        console.warn('Tooth model not found, using fallback geometry.');
        const geom = new THREE.IcosahedronGeometry(0.8, 2);
        toothModel = new THREE.Mesh(geom, premiumMaterial);
        scene.add(toothModel);
    }
);

// 3. Load the Tool
loader.load(
    'models/drill.glb',
    (gltf) => {
        toolModel = gltf.scene;
        toolModel.scale.set(0.2, 0.2, 0.2); // Adjust tool size
        scene.add(toolModel);
    },
    undefined,
    (error) => {
        console.warn('Tool model not found, using fallback geometry.');
        const geom = new THREE.CylinderGeometry(0.1, 0.1, 1.5, 16);
        toolModel = new THREE.Mesh(geom, premiumMaterial);
        scene.add(toolModel);
    }
);

// Orbit Variables
let orbitAngle = 0;
const toothRadius = 3.5; // How far the tooth is from the chair
const toolRadius = 5.0;  // How far the tool is from the chair

/* =========================================
   3. PARTICLES / DUST EFFECT
========================================= */
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 500;
const posArray = new Float32Array(particlesCount * 3);

for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 30;
}
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMaterial = new THREE.PointsMaterial({
    size: 0.05,
    color: 0x2563EB,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
});
const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

/* =========================================
   4. ANIMATION LOOP & ORBIT LOGIC
========================================= */
const clock = new THREE.Clock();
let scrollSpeedModifier = 1;

function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    // Advance the master orbit angle
    orbitAngle += 0.005 * scrollSpeedModifier;

    // Orbit the Tooth around the chair
    if (toothModel) {
        toothModel.position.x = Math.cos(orbitAngle) * toothRadius;
        toothModel.position.z = Math.sin(orbitAngle) * toothRadius;
        
        // Make the tooth spin and float gently while orbiting
        toothModel.rotation.y += 0.02 * scrollSpeedModifier;
        toothModel.position.y = Math.sin(elapsedTime * 1.5) * 0.3; 
    }

    // Orbit the Tool around the chair (Opposite side)
    if (toolModel) {
        // Adding Math.PI puts it exactly on the opposite side of the chair
        toolModel.position.x = Math.cos(orbitAngle + Math.PI) * toolRadius;
        toolModel.position.z = Math.sin(orbitAngle + Math.PI) * toolRadius;
        
        // Tumble the tool
        toolModel.rotation.x += 0.01;
        toolModel.rotation.y += 0.02;
    }

    // Particle subtle rotation
    particlesMesh.rotation.y = elapsedTime * 0.02;

    renderer.render(scene, camera);
}
animate();

/* Resize Handler */
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    
    // Dynamically adjust camera distance if they rotate their phone
    if (window.innerWidth < 768) {
        camera.position.z = 28;
    } else {
        camera.position.z = 18;
    }
    
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

/* =========================================
   5. GSAP & LENIS SMOOTH SCROLLING
========================================= */
gsap.registerPlugin(ScrollTrigger);

// 1. Initialize Lenis for buttery smooth scrolling
const lenis = new Lenis({
    duration: 1.2, // Controls the "weight" of the scroll
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Apple-like easing curve
    smoothWheel: true,
    touchMultiplier: 2, // Makes mobile swiping feel more responsive
});

// 2. Sync Lenis with GSAP ScrollTrigger
lenis.on('scroll', ScrollTrigger.update);

// 3. Sync GSAP's internal ticker to run Lenis
gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});

// 4. Disable GSAP's lag smoothing to prevent desyncs with WebGL
gsap.ticker.lagSmoothing(0);

ScrollTrigger.config({ ignoreMobileResize: true });

// Animate Camera zooming in slightly based on scroll
gsap.to(camera.position, {
    z: window.innerWidth < 768 ? 15 : 10, 
    y: 2,
    scrollTrigger: {
        trigger: "body",
        start: "top top",
        end: "bottom bottom",
        scrub: 1
    }
});

// Accelerate orbit on scroll
ScrollTrigger.create({
    trigger: "body",
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
        scrollSpeedModifier = 1 + Math.abs(self.getVelocity() / 100);
        if(scrollSpeedModifier > 5) scrollSpeedModifier = 5; 
        gsap.to(window, { duration: 0.5, onUpdate: () => { scrollSpeedModifier = 1; }});
    }
});

// Reveal Animations for sections
gsap.utils.toArray('.gs-reveal').forEach(elem => {
    gsap.fromTo(elem, 
        { autoAlpha: 0, y: 50 }, 
        {
            duration: 1, 
            autoAlpha: 1, 
            y: 0, 
            ease: "power3.out",
            scrollTrigger: {
                trigger: elem,
                start: "top 85%",
                toggleActions: "play none none reverse"
            }
        }
    );
});

/* =========================================
   6. UI INTERACTIONS
========================================= */

// Before/After Slider
const slider = document.getElementById('compare-slider');
const beforeContainer = document.getElementById('before-image-container');
const sliderHandle = document.getElementById('slider-handle');

if(slider) {
    slider.addEventListener('input', (e) => {
        const val = e.target.value;
        beforeContainer.style.width = `${val}%`;
        sliderHandle.style.left = `${val}%`;
        sliderHandle.style.transform = `translate(-50%, -50%) rotate(${val - 50}deg)`;
    });
}

// Live Social Proof Popups
const names = ["Rahul", "Priya", "Amit", "Neha", "Vikram"];
const actions = ["booked a consultation", "scheduled a teeth cleaning", "requested an appointment", "inquired about braces"];
const notifContainer = document.getElementById('notification-container');

function createNotification() {
    const name = names[Math.floor(Math.random() * names.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    
    const toast = document.createElement('div');
    toast.className = 'glass-panel border border-primary/30 px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg toast-enter text-sm w-max';
    toast.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">✓</div>
        <div>
            <p class="font-bold text-white">${name}</p>
            <p class="text-gray-400 text-xs">${action}</p>
        </div>
        <span class="text-xs text-gray-500 ml-4">Just now</span>
    `;
    
    notifContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.replace('toast-enter', 'toast-exit');
        setTimeout(() => toast.remove(), 500);
    }, 4000);
}

// Randomly trigger notifications
setTimeout(() => {
    createNotification();
    setInterval(() => {
        if (Math.random() > 0.4) createNotification();
    }, 8000);
}, 3000);