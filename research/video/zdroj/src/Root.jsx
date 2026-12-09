import React from 'react';
import { Composition } from 'remotion';
import { Promo } from './Promo.jsx';
import { FPS, TOTAL } from './timeline.js';

export const RemotionRoot = () => (
  <Composition id="Promo" component={Promo} durationInFrames={Math.round(TOTAL * FPS)} fps={FPS} width={1920} height={1080} />
);
