"use client";

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { mountTideglass } from '../../src/tideglass.js';

const EMPTY = Object.freeze({});

export const Tideglass = forwardRef(function Tideglass({
  options = EMPTY, onReady, onError, style, children, dangerouslySetInnerHTML, ...props
}, ref) {
  if (children != null || dangerouslySetInnerHTML != null) throw new TypeError('Place page content in a sibling layer above Tideglass.');
  const host = useRef(null);
  const live = useRef(null);
  const latest = useRef({ options, onReady, onError });
  latest.current = { options, onReady, onError };
  const handle = useRef(null);
  if (!handle.current) {
    handle.current = Object.freeze({
      getState: () => live.current?.getState(),
      pause: () => live.current?.pause(),
      play: () => live.current?.play(),
    });
  }
  useImperativeHandle(ref, () => handle.current, []);

  useEffect(() => {
    let active = true;
    let controller;
    try {
      controller = mountTideglass(host.current, latest.current.options);
      live.current = controller;
      controller.ready.then(() => {
        if (active) latest.current.onReady?.(handle.current);
      });
    } catch (error) {
      if (!latest.current.onError) throw error;
      latest.current.onError(error);
    }
    return () => {
      active = false;
      controller?.destroy();
      live.current = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    live.current?.update(options).catch(error => {
      if (active) latest.current.onError?.(error);
    });
    return () => { active = false; };
  }, [options]);

  return createElement('div', {
    ...props, ref: host, style: { width: '100%', height: '100%', ...style }, 'data-delivery-adapter': 'react',
  });
});

export default Tideglass;
