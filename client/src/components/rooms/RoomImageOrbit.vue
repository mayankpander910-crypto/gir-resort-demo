<script setup lang="ts">
const panels = [
  { title: 'Retreat inspiration 1', pinterestId: '870883646694972158' },
  { title: 'Retreat inspiration 2', pinterestId: '1039979738974561392' },
  { title: 'Retreat inspiration 3', pinterestId: '1113092864253702047' },
  { title: 'Retreat inspiration 4', pinterestId: '1052997956639705155' },
];

const angleStep = 360 / panels.length;
</script>

<template>
  <div
    class="room-orbit-gallery"
    role="region"
    aria-label="Retreat photo gallery"
    tabindex="0"
  >
    <div class="room-orbit-stage">
      <div class="room-orbit-track" data-testid="room-image-orbit-track">
        <figure
          v-for="(panel, index) in panels"
          :key="panel.title"
          class="room-orbit-card"
          :style="{ transform: `translate(-50%, -50%) rotateY(${index * angleStep}deg) translateZ(var(--room-orbit-radius))` }"
        >
          <iframe
            :src="`https://assets.pinterest.com/ext/embed.html?id=${encodeURIComponent(panel.pinterestId)}`"
            :title="`${panel.title} on Pinterest`"
            class="border-0"
            frameborder="0"
            scrolling="no"
            loading="lazy"
            allowfullscreen
          />
        </figure>
      </div>
    </div>
  </div>
</template>

<style scoped>
.room-orbit-gallery {
  --room-orbit-radius: clamp(230px, 34vw, 450px);
  position: relative;
  width: 100%;
  height: 350px;
  overflow: hidden;
  outline: none;
}

.room-orbit-stage {
  position: absolute;
  inset: 0;
  perspective: 1400px;
  perspective-origin: 50% 48%;
}

.room-orbit-track {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  animation: room-orbit-spin 42s linear infinite;
}

.room-orbit-card {
  position: absolute;
  top: 50%;
  left: 50%;
  width: clamp(230px, 32vw, 420px);
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 1rem;
  background: #fff;
  box-shadow: 0 20px 50px rgb(25 50 37 / 22%);
  backface-visibility: hidden;
}

.room-orbit-card img,
.room-orbit-card iframe {
  display: block;
  width: 100%;
  height: 100%;
}

@keyframes room-orbit-spin {
  from {
    transform: rotateY(0deg);
  }

  to {
    transform: rotateY(360deg);
  }
}

@media (max-width: 767px) {
  .room-orbit-gallery {
    --room-orbit-radius: clamp(175px, 45vw, 220px);
    height: 260px;
  }

  .room-orbit-card {
    width: clamp(210px, 68vw, 270px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .room-orbit-gallery {
    height: auto;
    overflow: visible;
  }

  .room-orbit-stage {
    position: relative;
    inset: auto;
    perspective: none;
  }

  .room-orbit-track {
    position: relative;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 1.25rem;
    animation: none;
    transform: none;
  }

  .room-orbit-card {
    position: relative;
    top: auto;
    left: auto;
    width: 100%;
    aspect-ratio: 4 / 3;
    transform: none !important;
  }
}
</style>
