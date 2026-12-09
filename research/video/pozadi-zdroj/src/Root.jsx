import React from 'react';
import { Composition } from 'remotion';
import { Loop, FPS, FRAMES } from './Loop.jsx';
export const Root = () => <Composition id="Loop" component={Loop} durationInFrames={FRAMES} fps={FPS} width={1920} height={1080} />;
