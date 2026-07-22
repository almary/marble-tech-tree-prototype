import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { AnimatePresence, LayoutGroup, motion, useIsPresent, useReducedMotion } from 'motion/react';
import { getObject, objects, outputsFor, tiers } from './data.js';
import './styles.css';

const sharedSpring = { type: 'spring', stiffness: 240, damping: 29, mass: 0.85 };
const fadeEase = [0.22, 0.8, 0.2, 1];
const arrowDrawEase = [0.42, 0, 0.58, 1];
const columnExitDuration = 0.42;
const columnExitOffset = 104;
const columnEnterDuration = 0.5;
const columnEnterLead = 0.08;
const arrowDrawDuration = 0.44;
const cascadeWindow = 0.24;
const columnExitMs = columnExitDuration * 1000;
const columnEnterStart = Math.max(0, columnExitDuration - columnEnterLead);
const columnEnterStartMs = columnEnterStart * 1000;
const arrowDrawMs = arrowDrawDuration * 1000;
const focusSwitchTransitionMs = (columnEnterStart + cascadeWindow + Math.max(columnEnterDuration, arrowDrawDuration)) * 1000;
const byTierDescending = (first, second) => (second.tier ?? -1) - (first.tier ?? -1);
const SharedImageLayoutContext = createContext({ enabled: true, layoutId: null });
const relationCardLayoutId = (focusId, kind, objectId) => `relation-card-${focusId}-${kind}-${objectId}`;
const relationImageLayoutId = (focusId, kind, objectId) => `relation-image-${focusId}-${kind}-${objectId}`;
const objectConnectionIdentity = (focusId, kind, relationId) => (
  kind === 'input'
    ? `object-edge-${relationId}-${focusId}`
    : `object-edge-${focusId}-${relationId}`
);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomizedCascadeDelays(keys, seed) {
  const shuffled = [...new Set(keys)].sort((first, second) => (
    stableHash(`${seed}:${first}`) - stableHash(`${seed}:${second}`)
  ));
  const lastIndex = Math.max(1, shuffled.length - 1);
  return Object.fromEntries(shuffled.map((key, index) => [key, (index / lastIndex) * cascadeWindow]));
}

const columnExitVariants = {
  exit: (direction = 0) => direction
    ? {
        opacity: 0,
        x: direction * columnExitOffset,
        scale: 1,
        transition: {
          opacity: { duration: columnExitDuration, ease: fadeEase },
          x: sharedSpring,
          scale: sharedSpring,
        },
      }
    : {
        opacity: 0,
        scale: 0.9,
        transition: {
          opacity: { duration: 0.16, ease: fadeEase },
          scale: sharedSpring,
        },
      },
};

function connectorCurves(kind) {
  return kind === 'input' ? [0.62, 0.56] : [0.58, 0.62];
}

function connectorPathBetween(source, target, stage, kind = 'output', targetKind = kind, curveProgress = 1) {
  if (!source || !target || !stage) return null;
  const startX = source.right - stage.left;
  const startY = source.top - stage.top + source.height / 2;
  const endX = target.left - stage.left;
  const endY = target.top - stage.top + target.height / 2;
  const horizontalGap = Math.max(0, endX - startX);
  const minimumSpan = stage.height <= 520 ? 56 : 72;
  const span = Math.max(minimumSpan, horizontalGap);
  const progress = Math.max(0, Math.min(1, curveProgress));
  const [initialStartCurve, initialEndCurve] = connectorCurves(kind);
  const [targetStartCurve, targetEndCurve] = connectorCurves(targetKind);
  const startCurve = initialStartCurve + ((targetStartCurve - initialStartCurve) * progress);
  const endCurve = initialEndCurve + ((targetEndCurve - initialEndCurve) * progress);
  return `M ${startX} ${startY} C ${startX + span * startCurve} ${startY}, ${endX - span * endCurve} ${endY}, ${endX} ${endY}`;
}

function FigmaArrowMarker({ id }) {
  return (
    <marker
      id={id}
      viewBox="0 0 14 24"
      refX="13.1"
      refY="12"
      markerWidth="14"
      markerHeight="24"
      markerUnits="userSpaceOnUse"
      orient="auto"
      overflow="visible"
    >
      <path
        d="M 2.45 2.45 L 12 12 L 2.45 21.55"
        fill="none"
        stroke="#c8c8c7"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </marker>
  );
}

function relationObjectsFor(id) {
  const object = getObject(id);
  if (!object) return { inputs: [], outputs: [] };

  const inputs = object.madeWith.map(getObject).filter(Boolean);
  const outputs = [...new Map([
    ...(object.outputs || []).map(getObject),
    ...outputsFor(object.id),
  ].filter(Boolean).map((output) => [output.id, output])).values()];

  return { inputs, outputs };
}

function ObjectImage({ object, shared = true, layoutId = null }) {
  const sharedLayout = useContext(SharedImageLayoutContext);
  const resolvedLayoutId = shared && sharedLayout.enabled
    ? layoutId || sharedLayout.layoutId || `object-image-${object.id}`
    : undefined;
  const image = (
    <img src={object.image} alt="" draggable="false" />
  );

  return (
    <motion.span
      className="shared-image"
      layoutId={resolvedLayoutId}
      transition={{ layout: sharedSpring }}
    >
      {image}
    </motion.span>
  );
}

function TreeCard({ object, onSelect, isReturning = false }) {
  return (
    <motion.button
      type="button"
      className={`tree-card${isReturning ? ' is-returning' : ''}`}
      data-object-id={object.id}
      data-returning={isReturning || undefined}
      layoutId={`object-card-${object.id}`}
      transition={{ layout: sharedSpring }}
      onClick={() => onSelect(object.id)}
      aria-label={`Open ${object.name}`}
    >
      <ObjectImage object={object} />
      <span className="object-title tree-object-title">{object.name}</span>
    </motion.button>
  );
}

function CloseButton({ onClick, label }) {
  return (
    <button type="button" className="close-button" onClick={onClick} aria-label={label}>
      <span className="close-button-face"><img src="/assets/close-icon.svg" alt="" /></span>
      <span className="close-button-depth" aria-hidden="true" />
    </button>
  );
}

function useTierScrollFades(scrollRef) {
  useLayoutEffect(() => {
    const scrollRoot = scrollRef.current;
    if (!scrollRoot) return undefined;

    const lists = [...scrollRoot.querySelectorAll('.tier-list')];
    let frame = 0;

    const updateList = (list) => {
      const maxScroll = Math.max(0, list.scrollHeight - list.clientHeight);
      const fadeRange = Number.parseFloat(getComputedStyle(list).getPropertyValue('--scroll-fade-range')) || 20;
      const topFade = Math.min(fadeRange, Math.max(0, list.scrollTop));
      const bottomFade = Math.min(fadeRange, Math.max(0, maxScroll - list.scrollTop));

      list.dataset.scrollable = maxScroll > 1 ? 'true' : 'false';
      list.style.setProperty('--scroll-fade-top', `${topFade}px`);
      list.style.setProperty('--scroll-fade-bottom', `${bottomFade}px`);
    };

    const updateAll = () => {
      frame = 0;
      lists.forEach(updateList);
    };
    const scheduleUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(updateAll);
    };

    const observer = new ResizeObserver(scheduleUpdate);
    lists.forEach((list) => {
      observer.observe(list);
      if (list.firstElementChild) observer.observe(list.firstElementChild);
      list.addEventListener('scroll', scheduleUpdate, { passive: true });
    });
    window.addEventListener('resize', scheduleUpdate);
    scheduleUpdate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      lists.forEach((list) => list.removeEventListener('scroll', scheduleUpdate));
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [scrollRef]);
}

function TreeView({ onSelect, onDismiss, focusTargetId, returningIds = [], isReceiving = false }) {
  const scrollRef = useRef(null);
  const returningIdSet = useMemo(() => new Set(returningIds), [returningIds]);
  useTierScrollFades(scrollRef);

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !focusTargetId) return;

    const target = scroller.querySelector(`[data-object-id="${focusTargetId}"]`);
    if (!target) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetLeft = scroller.scrollLeft + targetRect.left - scrollerRect.left;
    const centeredLeft = targetLeft - (scroller.clientWidth - targetRect.width) / 2;
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    let returnScrollLeft = centeredLeft;

    const returningCards = [...scroller.querySelectorAll('[data-returning="true"]')];
    if (returningCards.length > 1) {
      const returningBounds = returningCards.map((card) => {
        const rect = card.getBoundingClientRect();
        const left = scroller.scrollLeft + rect.left - scrollerRect.left;
        return { left, right: left + rect.width };
      });
      const groupLeft = Math.min(...returningBounds.map((bounds) => bounds.left));
      const groupRight = Math.max(...returningBounds.map((bounds) => bounds.right));
      const returnPadding = 20;
      const minimumScroll = groupRight - scroller.clientWidth + returnPadding;
      const maximumScroll = groupLeft - returnPadding;

      if (minimumScroll <= maximumScroll) {
        returnScrollLeft = Math.max(minimumScroll, Math.min(maximumScroll, centeredLeft));
      }
    }

    scroller.scrollLeft = Math.max(0, Math.min(maxScroll, returnScrollLeft));
  }, [focusTargetId]);

  return (
    <motion.section
      className={`tree-screen${isReceiving ? ' is-receiving' : ''}`}
      aria-label="Craft Progress tech tree"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1 }}
    >
      <motion.div className="progress-label" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>Craft Progress</motion.div>
      <motion.div className="tree-close-wrap" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
        <CloseButton onClick={onDismiss} label="Close Craft Progress" />
      </motion.div>
      <motion.div layoutScroll ref={scrollRef} className="tree-scroll" tabIndex="0" aria-label="Horizontally scrollable craft tiers">
        <div className="tree-canvas">
          {tiers.map((tier, tierIndex) => (
            <motion.section
              className="tier-column"
              key={tier.label}
              aria-labelledby={`tier-${tierIndex}`}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <h2 id={`tier-${tierIndex}`}>{tier.label}</h2>
              <div className="tier-list">
                {tier.ids.map((id) => (
                  <TreeCard object={getObject(id)} isReturning={returningIdSet.has(id)} onSelect={onSelect} key={id} />
                ))}
              </div>
            </motion.section>
          ))}
        </div>
      </motion.div>
      <motion.div className="scroll-cue" aria-hidden="true" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}><span />Swipe to explore tiers</motion.div>
    </motion.section>
  );
}

function Trait({ trait }) {
  return (
    <div className="trait">
      <span className={`trait-dots ${trait.tone}`} aria-label={`${trait.value} out of 3`}>
        {[0, 1, 2].map((index) => <i className={index < trait.value ? 'filled' : ''} key={index} />)}
      </span>
      <span>{trait.name}</span>
    </div>
  );
}

function Stars({ value = 1 }) {
  return (
    <span className="stars" aria-label={`${value} out of 3 stars`}>
      {[0, 1, 2].map((index) => (
        <img src={index < value ? '/assets/star-filled.svg' : '/assets/star-empty.svg'} alt="" key={index} />
      ))}
    </span>
  );
}

const RelationCard = React.forwardRef(function RelationCard({
  object,
  kind,
  onSelect,
  isCenterHandoff = false,
  handoffArrived = false,
  isTreeHandoffTarget = false,
  isViewPresent = true,
  useTreeLayoutIds = false,
  cardLayoutId,
  imageLayoutId,
  switchTransition = null,
  cascadeDelay = 0,
}, ref) {
  const isPresent = useIsPresent();
  const wasTreeHandoffTargetRef = useRef(isTreeHandoffTarget);
  const isRevealingTreeHandoff = wasTreeHandoffTargetRef.current && !isTreeHandoffTarget;
  const isHidden = !isViewPresent || isTreeHandoffTarget || (isCenterHandoff && !handoffArrived);
  const switchDirection = switchTransition?.direction || 0;
  const incomingOffset = -switchDirection * 56;
  const isWaitingToEnter = Boolean(switchDirection && switchTransition?.phase === 'leaving' && !isCenterHandoff);
  const hiddenScale = isCenterHandoff || isTreeHandoffTarget ? 1 : 0.9;
  const entryDelay = switchDirection && !isCenterHandoff ? cascadeDelay : 0;
  const resolvedCardLayoutId = useTreeLayoutIds ? `object-card-${object.id}` : cardLayoutId;
  const resolvedImageLayoutId = useTreeLayoutIds ? `object-image-${object.id}` : imageLayoutId;

  useLayoutEffect(() => {
    wasTreeHandoffTargetRef.current = isTreeHandoffTarget;
  }, [isTreeHandoffTarget]);

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`relation-card${isCenterHandoff ? ' is-center-handoff' : ''}${isTreeHandoffTarget ? ' is-tree-handoff-target' : ''}`}
      layoutId={resolvedCardLayoutId}
      data-connector={isPresent && isViewPresent ? kind : undefined}
      data-object-id={object.id}
      data-cascade-delay={entryDelay || undefined}
      onClick={() => {
        if (!isTreeHandoffTarget && !switchTransition) onSelect(object.id, kind);
      }}
      aria-label={`Focus ${object.name}`}
      aria-disabled={switchTransition ? true : undefined}
      variants={columnExitVariants}
      initial={isCenterHandoff || isTreeHandoffTarget
        ? false
        : switchDirection
          ? { opacity: 0, scale: 1, x: incomingOffset, y: 0 }
          : { opacity: 0, scale: 0.86, x: 0, y: kind === 'input' ? -12 : 12 }}
      animate={{
        opacity: isHidden || isWaitingToEnter ? 0 : 1,
        scale: isHidden ? hiddenScale : 1,
        x: isWaitingToEnter ? incomingOffset : 0,
        y: 0,
      }}
      exit="exit"
      transition={{
        layout: sharedSpring,
        opacity: {
          duration: isCenterHandoff || isTreeHandoffTarget || isRevealingTreeHandoff ? 0 : columnEnterDuration,
          delay: entryDelay,
          ease: fadeEase,
        },
        scale: { ...sharedSpring, delay: entryDelay },
        x: { ...sharedSpring, delay: entryDelay },
        y: { ...sharedSpring, delay: entryDelay },
      }}
    >
      <ObjectImage object={object} layoutId={resolvedImageLayoutId} />
      <span className="relation-title">{object.name}</span>
    </motion.button>
  );
});

const BlueprintCard = React.forwardRef(function BlueprintCard({ blueprint, index, reducedMotion, isViewPresent = true, switchTransition = null, cascadeDelay = 0 }, ref) {
  const isNew = blueprint.kind === 'new';
  const isPresent = useIsPresent();
  const switchDirection = switchTransition?.direction || 0;
  const incomingOffset = -switchDirection * 56;
  const isWaitingToEnter = Boolean(switchDirection && switchTransition?.phase === 'leaving');
  return (
    <motion.button
      ref={ref}
      type="button"
      className={`blueprint-card${isNew ? ' is-new' : ''}`}
      layout="position"
      data-connector={isPresent && isViewPresent ? 'output' : undefined}
      data-object-id={blueprint.id}
      data-cascade-delay={switchDirection ? cascadeDelay : undefined}
      aria-label={isNew ? 'Start a new craft' : `Blueprint: ${blueprint.name}`}
      variants={columnExitVariants}
      initial={reducedMotion
        ? false
        : switchDirection
          ? { opacity: 0, scale: 1, x: incomingOffset, rotate: index % 2 ? -1 : 1 }
          : { opacity: 0, scale: 0.88, x: 0, rotate: index % 2 ? -2 : 2 }}
      animate={{
        opacity: isViewPresent && !isWaitingToEnter ? 1 : 0,
        scale: isViewPresent ? 1 : 0.9,
        x: isWaitingToEnter ? incomingOffset : 0,
        rotate: index % 2 ? -1 : 1,
      }}
      exit="exit"
      transition={reducedMotion ? { duration: 0 } : {
        opacity: { duration: columnEnterDuration, delay: switchDirection ? cascadeDelay : 0, ease: fadeEase },
        scale: { ...sharedSpring, delay: switchDirection ? cascadeDelay : 0 },
        x: { ...sharedSpring, delay: switchDirection ? cascadeDelay : 0 },
        rotate: { ...sharedSpring, delay: switchDirection ? cascadeDelay : 0 },
        layout: sharedSpring,
      }}
    >
      {isNew && <img src="/assets/plus-icon.svg" alt="" />}
      <strong>{blueprint.name}</strong>
      {blueprint.description && <span>{blueprint.description}</span>}
    </motion.button>
  );
});

function useConnections(stageRef, selectedId, inputCount, outputCount, focusSwitch) {
  const [connectionState, setConnectionState] = useState({ width: 1024, height: 716, paths: [] });
  const activeSelectedIdRef = useRef(selectedId);
  activeSelectedIdRef.current = selectedId;
  const preservedConnectionId = focusSwitch
    ? objectConnectionIdentity(focusSwitch.fromId, focusSwitch.kind, focusSwitch.toId)
    : null;

  const measure = useCallback(() => {
    if (activeSelectedIdRef.current !== selectedId) return;
    if (focusSwitch && selectedId === focusSwitch.fromId) return;
    const stage = stageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    const center = stage.querySelector('[data-center-anchor]');
    if (!center || center.dataset.objectId !== selectedId) return;
    const movingPreviousCard = focusSwitch
      ? document.querySelector(`.center-exit-shell[data-center-exit-key="${focusSwitch.key}"]`)
      : null;
    const movingIncomingCard = focusSwitch
      ? document.querySelector(`.switch-connector-anchor[data-switch-anchor-key="${focusSwitch.key}"]`)
      : null;
    if (
      focusSwitch
      && (!movingPreviousCard || !movingIncomingCard)
      && performance.now() - focusSwitch.startedAt < 100
    ) return;
    const centerRect = center.getBoundingClientRect();
    const paths = [];

    stage.querySelectorAll('[data-connector="input"]').forEach((node) => {
      const identity = node.classList.contains('relation-card')
        ? objectConnectionIdentity(selectedId, 'input', node.dataset.objectId)
        : `aux-input-${selectedId}-${node.dataset.objectId}`;
      const isPreserved = identity === preservedConnectionId;
      paths.push({
        key: `input-${node.dataset.objectId}`,
        identity,
        d: connectorPathBetween(
          (isPreserved && movingPreviousCard ? movingPreviousCard : node).getBoundingClientRect(),
          (isPreserved && movingIncomingCard ? movingIncomingCard : center).getBoundingClientRect(),
          stageRect,
          isPreserved ? focusSwitch.kind : 'input',
          'input',
          isPreserved ? (performance.now() - focusSwitch.startedAt) / columnExitMs : 1,
        ),
      });
    });

    stage.querySelectorAll('[data-connector="output"]').forEach((node) => {
      const identity = node.classList.contains('relation-card')
        ? objectConnectionIdentity(selectedId, 'output', node.dataset.objectId)
        : `aux-output-${selectedId}-${node.dataset.objectId}`;
      const isPreserved = identity === preservedConnectionId;
      paths.push({
        key: `output-${node.dataset.objectId}`,
        identity,
        d: connectorPathBetween(
          (isPreserved && movingIncomingCard ? movingIncomingCard : center).getBoundingClientRect(),
          (isPreserved && movingPreviousCard ? movingPreviousCard : node).getBoundingClientRect(),
          stageRect,
          isPreserved ? focusSwitch.kind : 'output',
          'output',
          isPreserved ? (performance.now() - focusSwitch.startedAt) / columnExitMs : 1,
        ),
      });
    });

    if (activeSelectedIdRef.current === selectedId) {
      setConnectionState({ width: stage.clientWidth, height: stage.clientHeight, paths });
    }
  }, [focusSwitch, preservedConnectionId, selectedId, stageRef]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    let frame = 0;
    let measureFrame = 0;
    const startedAt = performance.now();
    const scheduleMeasure = () => {
      cancelAnimationFrame(measureFrame);
      measureFrame = requestAnimationFrame(measure);
    };
    const trackMovingCards = (now) => {
      measure();
      if (now - startedAt < focusSwitchTransitionMs + 100) frame = requestAnimationFrame(trackMovingCards);
    };
    frame = requestAnimationFrame(trackMovingCards);

    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(stage);
    stage.querySelectorAll('[data-center-anchor], [data-connector]').forEach((node) => observer.observe(node));
    const rails = [...stage.querySelectorAll('.relation-list')];
    rails.forEach((rail) => {
      observer.observe(rail);
      rail.addEventListener('scroll', scheduleMeasure, { passive: true });
    });
    window.addEventListener('resize', scheduleMeasure);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      observer.disconnect();
      rails.forEach((rail) => rail.removeEventListener('scroll', scheduleMeasure));
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [measure, selectedId, inputCount, outputCount]);

  return connectionState;
}

function Connections({
  state,
  reducedMotion,
  transitionKey,
  shouldDraw = true,
  cascadeDelays = {},
  preservedConnectionKey = null,
  preservedConnectionId = null,
  preservedConnectionPath = null,
}) {
  const [visibleTipKeys, setVisibleTipKeys] = useState(() => new Set());
  const activeTransitionKeyRef = useRef(transitionKey);
  const pathKeySignature = state.paths.map((path) => `${path.identity}:${path.key}`).join('|');

  useEffect(() => {
    if (reducedMotion) {
      setVisibleTipKeys(new Set(state.paths.map((path) => path.identity)));
      return undefined;
    }

    const isNewFocus = activeTransitionKeyRef.current !== transitionKey;
    activeTransitionKeyRef.current = transitionKey;
    const activeIdentities = new Set(state.paths.map((path) => path.identity));

    setVisibleTipKeys((current) => {
      if (isNewFocus) return new Set(preservedConnectionId ? [preservedConnectionId] : []);

      const next = new Set([...current].filter((identity) => activeIdentities.has(identity)));
      if (preservedConnectionId) next.add(preservedConnectionId);
      return next;
    });
    if (!shouldDraw) return undefined;

    const timers = state.paths
      .filter((path) => path.identity !== preservedConnectionId)
      .map((path) => window.setTimeout(() => {
        setVisibleTipKeys((current) => new Set([...current, path.identity]));
      }, ((cascadeDelays[path.key] || 0) * 1000) + (arrowDrawMs * 0.88)));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [pathKeySignature, preservedConnectionId, reducedMotion, shouldDraw, transitionKey]);

  return (
    <svg className="connections" viewBox={`0 0 ${state.width} ${state.height}`} aria-hidden="true">
      <defs>
        <FigmaArrowMarker id="arrow-tip" />
      </defs>
      <AnimatePresence initial={false}>
        {state.paths.map((path) => {
          const isPreserved = path.identity === preservedConnectionId;
          const delay = cascadeDelays[path.key] || 0;
          const displayedPath = isPreserved
            && preservedConnectionPath
            && path.key !== preservedConnectionKey
            ? preservedConnectionPath
            : path.d;
          return (
            <motion.path
              key={path.identity}
              data-connection-key={path.key}
              data-connection-identity={path.identity}
              data-cascade-delay={delay || undefined}
              data-preserved={isPreserved || undefined}
              d={displayedPath}
              fill="none"
              stroke="#c8c8c7"
              strokeWidth="3"
              strokeLinecap="round"
              markerEnd={visibleTipKeys.has(path.identity) ? 'url(#arrow-tip)' : undefined}
              initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
              animate={{
                pathLength: shouldDraw || isPreserved ? 1 : 0,
                opacity: shouldDraw || isPreserved ? 1 : 0,
              }}
              exit={{ pathLength: 0, opacity: 0, transition: { duration: reducedMotion ? 0 : 0.18, ease: fadeEase } }}
              transition={{
                pathLength: { duration: reducedMotion || isPreserved ? 0 : arrowDrawDuration, delay: shouldDraw ? delay : 0, ease: arrowDrawEase },
                opacity: { duration: reducedMotion || isPreserved ? 0 : 0.2, delay: shouldDraw ? delay : 0, ease: fadeEase },
                d: { duration: 0 },
              }}
            />
          );
        })}
      </AnimatePresence>
    </svg>
  );
}

const OriginCard = React.forwardRef(function OriginCard({ object, reducedMotion, isViewPresent = true, switchTransition = null, cascadeDelay = 0 }, ref) {
  const isPresent = useIsPresent();
  const switchDirection = switchTransition?.direction || 0;
  const incomingOffset = -switchDirection * 56;
  const isWaitingToEnter = Boolean(switchDirection && switchTransition?.phase === 'leaving');

  return (
    <motion.div
      ref={ref}
      className="origin-card"
      layout="position"
      data-connector={isPresent && isViewPresent ? 'input' : undefined}
      data-object-id={`origin-${object.id}`}
      data-cascade-delay={switchDirection ? cascadeDelay : undefined}
      variants={columnExitVariants}
      initial={reducedMotion ? false : switchDirection ? { opacity: 0, scale: 1, x: incomingOffset } : { opacity: 0, scale: 0.9, x: 0 }}
      animate={{ opacity: isViewPresent && !isWaitingToEnter ? 1 : 0, scale: isViewPresent ? 1 : 0.9, x: isWaitingToEnter ? incomingOffset : 0 }}
      exit="exit"
      transition={reducedMotion ? { duration: 0 } : {
        opacity: { duration: columnEnterDuration, delay: switchDirection ? cascadeDelay : 0, ease: fadeEase },
        scale: { ...sharedSpring, delay: switchDirection ? cascadeDelay : 0 },
        x: { ...sharedSpring, delay: switchDirection ? cascadeDelay : 0 },
        layout: sharedSpring,
      }}
    >
      Gathered directly from the island
    </motion.div>
  );
});

function FocusCardAnchor({ object, reducedMotion, incomingLayout, onIncomingComplete, isViewPresent, useTreeLayoutIds, children }) {
  const isPresent = useIsPresent();
  const activeIncomingLayout = incomingLayout?.objectId === object.id ? incomingLayout : null;
  const cardLayoutId = !isPresent
    ? undefined
    : !useTreeLayoutIds && isViewPresent
      ? activeIncomingLayout?.cardId || `object-card-${object.id}`
      : `object-card-${object.id}`;
  const imageLayoutId = !useTreeLayoutIds && isViewPresent
    ? activeIncomingLayout?.imageId || `object-image-${object.id}`
    : `object-image-${object.id}`;

  return (
    <SharedImageLayoutContext.Provider value={{ enabled: isPresent, layoutId: imageLayoutId }}>
      <motion.article
        className="focus-card"
        data-center-anchor={isPresent || undefined}
        data-object-id={object.id}
        layoutId={cardLayoutId}
        aria-hidden={isPresent ? undefined : true}
        transition={{ layout: reducedMotion ? { duration: 0 } : sharedSpring }}
        onLayoutAnimationComplete={() => {
          if (activeIncomingLayout) onIncomingComplete(activeIncomingLayout.cardId);
        }}
      >
        {children}
      </motion.article>
    </SharedImageLayoutContext.Provider>
  );
}

function elementBox(element) {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

function offsetBox(box, offsetX) {
  return box ? { ...box, left: box.left + offsetX } : box;
}

function fallbackCenterExitTarget(handoff) {
  const offsetX = handoff.direction * columnExitOffset;
  return {
    mode: 'fallback',
    card: offsetBox(handoff.from.card, offsetX),
    image: offsetBox(handoff.from.image, offsetX),
    title: offsetBox(handoff.from.title, offsetX),
  };
}

const transparentCardShadow = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px';

function cardBox(element) {
  if (!element) return null;
  const computedStyle = getComputedStyle(element);
  return {
    ...elementBox(element),
    borderRadius: computedStyle.borderRadius,
    boxShadow: computedStyle.boxShadow === 'none'
      ? transparentCardShadow
      : computedStyle.boxShadow,
  };
}

function measureWithoutProjection(elements, measure) {
  const inlineTransforms = elements.map((element) => element?.style.transform || '');
  elements.forEach((element) => {
    if (element) element.style.transform = 'none';
  });

  const result = measure();

  elements.forEach((element, index) => {
    if (!element) return;
    if (inlineTransforms[index]) element.style.transform = inlineTransforms[index];
    else element.style.removeProperty('transform');
  });

  return result;
}

function captureCardHandoff(object, card, titleSelector, variant) {
  const image = card?.querySelector('.shared-image');
  const title = card?.querySelector(titleSelector);
  if (!object || !card || !image || !title) return null;

  return {
    id: object.id,
    object,
    sourceVariant: variant,
    from: {
      card: cardBox(card),
      image: elementBox(image),
      title: {
        ...elementBox(title),
        fontSize: Number.parseFloat(getComputedStyle(title).fontSize),
      },
    },
  };
}

function captureTreeRelations(selectedId, handoffKey) {
  const { inputs, outputs } = relationObjectsFor(selectedId);
  const related = [...new Map([...inputs, ...outputs].map((object) => [object.id, object])).values()];
  const items = related.map((object) => {
    const card = document.querySelector(`.tree-card[data-object-id="${object.id}"]`);
    return captureCardHandoff(object, card, '.tree-object-title', 'tree');
  }).filter(Boolean);

  return items.length ? { key: handoffKey, phase: 'opening', items } : null;
}

function captureFocusedRelations(stage, selectedObject, handoffKey) {
  if (!stage || !selectedObject) return null;

  const captured = new Map();
  const center = stage.querySelector('[data-center-anchor]');
  const centerItem = captureCardHandoff(selectedObject, center, '.focus-object-title', 'focus');
  if (centerItem) captured.set(centerItem.id, centerItem);

  stage.querySelectorAll('.relation-card[data-connector][data-object-id]').forEach((card) => {
    const object = getObject(card.dataset.objectId);
    const item = captureCardHandoff(object, card, '.relation-title', 'relation');
    if (item && !captured.has(item.id)) captured.set(item.id, item);
  });

  const items = [...captured.values()];
  return items.length ? { key: handoffKey, phase: 'closing', items } : null;
}

function ObjectHandoffOverlay({ handoff, reducedMotion, onComplete }) {
  const [targets, setTargets] = useState({});
  const completedIdsRef = useRef(new Set());

  useLayoutEffect(() => {
    if (!handoff) return undefined;

    let frame = 0;
    let attempts = 0;
    completedIdsRef.current = new Set();
    setTargets({});

    const measureTargets = () => {
      const nextTargets = {};

      handoff.items.forEach((item) => {
        const selector = handoff.phase === 'opening'
          ? `.relation-card.is-tree-handoff-target[data-object-id="${item.id}"]`
          : `.tree-card[data-object-id="${item.id}"]`;
        const card = document.querySelector(selector);
        const image = card?.querySelector('.shared-image');
        const title = card?.querySelector(handoff.phase === 'opening' ? '.relation-title' : '.tree-object-title');
        if (!card || !image || !title) return;

        nextTargets[item.id] = measureWithoutProjection(
          handoff.phase === 'closing' ? [card, image, title] : [],
          () => ({
            card: cardBox(card),
            image: elementBox(image),
            title: {
              ...elementBox(title),
              fontSize: Number.parseFloat(getComputedStyle(title).fontSize),
            },
          }),
        );
      });

      if (Object.keys(nextTargets).length === handoff.items.length) {
        setTargets(nextTargets);
      } else if (attempts++ < 30) {
        frame = requestAnimationFrame(measureTargets);
      }
    };

    frame = requestAnimationFrame(measureTargets);
    return () => cancelAnimationFrame(frame);
  }, [handoff]);

  if (!handoff) return null;

  const targetVariant = handoff.phase === 'opening' ? 'relation' : 'tree';
  const movement = reducedMotion ? { duration: 0 } : sharedSpring;
  const shellMovement = reducedMotion ? { duration: 0 } : {
    ...sharedSpring,
    borderRadius: { duration: 0.38, ease: fadeEase },
    boxShadow: { duration: 0.42, ease: fadeEase },
  };
  const markComplete = (id) => {
    if (!targets[id]) return;
    completedIdsRef.current.add(id);
    if (completedIdsRef.current.size === handoff.items.length) onComplete(handoff.key);
  };

  return createPortal(
    <motion.div className="center-exit-layer" initial={{ opacity: 1 }} animate={{ opacity: 1 }} transition={{ duration: 0 }}>
      {handoff.items.map((item) => {
        const target = targets[item.id];
        const destination = target || item.from;

        return (
          <React.Fragment key={`${handoff.key}-${item.id}`}>
            <motion.div
              className="center-exit-shell"
              initial={item.from.card}
              animate={destination.card}
              transition={shellMovement}
              onAnimationComplete={() => {
                if (target) markComplete(item.id);
              }}
            />
            <motion.img
              className="center-exit-image"
              src={item.object.image}
              alt=""
              initial={item.from.image}
              animate={destination.image}
              transition={movement}
            />
            <motion.div
              className={`center-exit-title ${item.sourceVariant}-variant`}
              initial={{ ...item.from.title, opacity: 1 }}
              animate={{ ...destination.title, opacity: target ? 0 : 1 }}
              transition={reducedMotion ? { duration: 0 } : {
                ...sharedSpring,
                opacity: { duration: 0.16, delay: 0.04, ease: fadeEase },
              }}
            >
              {item.object.name}
            </motion.div>
            <motion.div
              className={`center-exit-title ${targetVariant}-variant`}
              initial={{ ...item.from.title, opacity: 0 }}
              animate={{ ...destination.title, opacity: target ? 1 : 0 }}
              transition={reducedMotion ? { duration: 0 } : {
                ...sharedSpring,
                opacity: { duration: 0.18, delay: 0.08, ease: fadeEase },
              }}
            >
              {item.object.name}
            </motion.div>
          </React.Fragment>
        );
      })}
    </motion.div>,
    document.body,
  );
}

function CenterExitOverlay({ handoff, reducedMotion, onArrive }) {
  const [target, setTarget] = useState(null);

  useLayoutEffect(() => {
    if (!handoff || handoff.arrived) return undefined;

    let frame = 0;
    let attempts = 0;
    setTarget(null);

    if (!handoff.hasDestination) {
      setTarget(fallbackCenterExitTarget(handoff));
      return undefined;
    }

    const measureTarget = () => {
      const card = document.querySelector(`.relation-card.is-center-handoff[data-object-id="${handoff.object.id}"]`);
      const image = card?.querySelector('.shared-image');
      const title = card?.querySelector('.relation-title');
      if (card && image && title) {
        setTarget({
          mode: 'relation',
          ...measureWithoutProjection([card, image, title], () => ({
            card: elementBox(card),
            image: elementBox(image),
            title: {
              ...elementBox(title),
              fontSize: Number.parseFloat(getComputedStyle(title).fontSize),
            },
          })),
        });
        return;
      }
      if (attempts++ < 12) frame = requestAnimationFrame(measureTarget);
      else setTarget(fallbackCenterExitTarget(handoff));
    };

    frame = requestAnimationFrame(measureTarget);

    return () => cancelAnimationFrame(frame);
  }, [handoff?.arrived, handoff?.key]);

  if (!handoff) return null;

  const destination = target || handoff.from;
  const isFallback = target?.mode === 'fallback';
  const movement = reducedMotion ? { duration: 0 } : sharedSpring;
  const fallbackMovement = reducedMotion ? { duration: 0 } : {
    ...sharedSpring,
    opacity: { duration: columnExitDuration, ease: fadeEase },
  };
  const activeMovement = isFallback ? fallbackMovement : movement;
  const overlay = (
    <motion.div
      className="center-exit-layer"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0 }}
    >
      <motion.div
        key={target ? 'moving-shell' : 'waiting-shell'}
        className="center-exit-shell"
        data-center-exit-key={handoff.key}
        data-object-id={handoff.object.id}
        initial={handoff.from.card}
        animate={{ ...destination.card, opacity: isFallback ? 0 : 1 }}
        transition={activeMovement}
        onAnimationComplete={() => {
          if (target && !handoff.arrived) onArrive(handoff.key);
        }}
      />
      <motion.img
        key={target ? 'moving-image' : 'waiting-image'}
        className="center-exit-image"
        src={handoff.object.image}
        alt=""
        initial={handoff.from.image}
        animate={{ ...destination.image, opacity: isFallback ? 0 : 1 }}
        transition={activeMovement}
      />
      <motion.div
        key={target ? 'moving-focus-title' : 'waiting-focus-title'}
        className="center-exit-title focus-variant"
        initial={{
          ...handoff.from.title,
          opacity: 1,
        }}
        animate={{
          ...destination.title,
          opacity: target ? 0 : 1,
        }}
        transition={reducedMotion ? { duration: 0 } : {
          ...sharedSpring,
          opacity: { duration: 0.16, delay: 0.04, ease: fadeEase },
        }}
      >
        {handoff.object.name}
      </motion.div>
      <motion.div
        key={target ? 'moving-relation-title' : 'waiting-relation-title'}
        className="center-exit-title relation-variant"
        initial={{
          ...handoff.from.title,
          opacity: 0,
        }}
        animate={{
          ...destination.title,
          opacity: target && !isFallback ? 1 : 0,
        }}
        transition={reducedMotion ? { duration: 0 } : {
          ...sharedSpring,
          opacity: { duration: 0.18, delay: 0.08, ease: fadeEase },
        }}
      >
        {handoff.object.name}
      </motion.div>
    </motion.div>
  );

  return createPortal(overlay, document.body);
}

function SwitchConnectorAnchor({ transition, reducedMotion }) {
  const [target, setTarget] = useState(null);

  useLayoutEffect(() => {
    if (!transition) return undefined;

    let frame = 0;
    let attempts = 0;
    setTarget(null);

    const measureTarget = () => {
      const center = document.querySelector(`[data-center-anchor][data-object-id="${transition.toId}"]`);
      if (center) {
        setTarget(measureWithoutProjection([center], () => elementBox(center)));
        return;
      }
      if (attempts++ < 30) frame = requestAnimationFrame(measureTarget);
    };

    frame = requestAnimationFrame(measureTarget);
    return () => cancelAnimationFrame(frame);
  }, [transition?.key]);

  if (!transition?.incomingFrom) return null;

  return createPortal(
    <motion.div
      className="switch-connector-anchor"
      data-switch-anchor-key={transition.key}
      initial={transition.incomingFrom}
      animate={target || transition.incomingFrom}
      transition={reducedMotion ? { duration: 0 } : sharedSpring}
    />,
    document.body,
  );
}

function FocusView({ selectedId, onSelect, onClose, openingHandoffIds = [] }) {
  const reducedMotion = useReducedMotion();
  const isPresent = useIsPresent();
  const stageRef = useRef(null);
  const closeTimerRef = useRef(0);
  const switchPhaseTimerRef = useRef(0);
  const switchTimerRef = useRef(0);
  const handoffSequenceRef = useRef(0);
  const [actionState, setActionState] = useState('idle');
  const [isReorganizing, setIsReorganizing] = useState(() => !reducedMotion);
  const [isPreparingClose, setIsPreparingClose] = useState(false);
  const [centerExitHandoff, setCenterExitHandoff] = useState(null);
  const [incomingLayout, setIncomingLayout] = useState(null);
  const [focusSwitch, setFocusSwitch] = useState(null);
  const object = getObject(selectedId) || getObject('stone-oven');
  const relations = relationObjectsFor(object.id);
  const inputs = relations.inputs.sort(byTierDescending);
  const existingOutputs = relations.outputs.sort(byTierDescending);
  const openingHandoffIdSet = useMemo(() => new Set(openingHandoffIds), [openingHandoffIds]);
  const existingOutputNames = new Set(existingOutputs.map((output) => output.name.toLocaleLowerCase()));
  const availableBlueprints = object.blueprints || [
    { id: `new-${object.id}`, name: 'New craft', description: '', kind: 'new' },
    { id: `upgrade-${object.id}`, name: `${object.name} Upgrade`, description: 'A stronger version waiting to be discovered' },
    { id: `island-${object.id}`, name: `Island ${object.type}`, description: 'A new blueprint built around this object' },
  ];
  const blueprints = availableBlueprints.filter((blueprint) => (
    !existingOutputs.some((output) => output.id === blueprint.id)
    && !existingOutputNames.has(blueprint.name.toLocaleLowerCase())
  ));
  const traits = object.traits || [
    { name: 'Utility', value: 2, tone: 'success' },
    { name: 'Durability', value: 2, tone: 'neutral' },
    { name: 'Versatility', value: 2, tone: 'warning' },
  ];
  const preservedConnectionKey = focusSwitch
    ? `${focusSwitch.kind === 'output' ? 'input' : 'output'}-${focusSwitch.fromId}`
    : null;
  const preservedConnectionId = focusSwitch
    ? objectConnectionIdentity(focusSwitch.fromId, focusSwitch.kind, focusSwitch.toId)
    : null;
  const inputConnectionKeys = inputs.length
    ? inputs.map((input) => `input-${input.id}`)
    : [`input-origin-${object.id}`];
  const outputConnectionKeys = [
    ...existingOutputs.map((output) => `output-${output.id}`),
    ...blueprints.map((blueprint) => `output-${blueprint.id}`),
  ];
  const incomingConnectionKeySignature = `${inputConnectionKeys.join('|')}::${outputConnectionKeys.join('|')}`;
  const cascadeDelays = useMemo(() => {
    if (!focusSwitch) return {};

    const availableKeys = (keys) => keys.filter((key) => key !== preservedConnectionKey);
    return {
      ...randomizedCascadeDelays(availableKeys(inputConnectionKeys), `${focusSwitch.key}:input`),
      ...randomizedCascadeDelays(availableKeys(outputConnectionKeys), `${focusSwitch.key}:output`),
    };
  }, [focusSwitch?.key, incomingConnectionKeySignature, preservedConnectionKey]);
  const connections = useConnections(
    stageRef,
    selectedId,
    inputs.length,
    existingOutputs.length + blueprints.length,
    focusSwitch,
  );
  const centerHandoffId = centerExitHandoff?.object.id || null;
  const handoffArrived = Boolean(centerExitHandoff?.arrived);

  const finishIncomingLayout = useCallback((cardId) => {
    setIncomingLayout((current) => (
      current?.cardId === cardId ? null : current
    ));
  }, []);

  useEffect(() => {
    if (!incomingLayout || incomingLayout.objectId !== selectedId) return undefined;

    const incomingKey = incomingLayout.cardId;
    const timer = window.setTimeout(() => {
      setIncomingLayout((current) => (
        current?.cardId === incomingKey ? null : current
      ));
    }, reducedMotion ? 0 : 820);

    return () => window.clearTimeout(timer);
  }, [incomingLayout, reducedMotion, selectedId]);

  useEffect(() => {
    if (reducedMotion) {
      setIsReorganizing(false);
      return undefined;
    }

    setIsReorganizing(true);
    const timer = window.setTimeout(() => setIsReorganizing(false), 820);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, selectedId]);

  const selectRelation = useCallback((id, kind) => {
    if (id === selectedId || focusSwitch || isPreparingClose) return;

    if (incomingLayout) {
      stageRef.current
        ?.querySelectorAll(`.relation-card[data-object-id="${object.id}"]`)
        .forEach((card) => {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
        });
    }

    setIncomingLayout({
      objectId: id,
      cardId: relationCardLayoutId(selectedId, kind, id),
      imageId: relationImageLayoutId(selectedId, kind, id),
    });

    const stage = stageRef.current;
    const center = stage?.querySelector('[data-center-anchor]');
    const selectedCard = stage?.querySelector(`.relation-card[data-connector="${kind}"][data-object-id="${id}"]`);
    const image = center?.querySelector('.shared-image');
    const title = center?.querySelector('.focus-object-title');
    const handoffKey = `${selectedId}-${id}-${++handoffSequenceRef.current}`;
    if (!reducedMotion && center && selectedCard && image && title) {
      const destinationRelations = relationObjectsFor(id);
      const destinationObjects = kind === 'output'
        ? destinationRelations.inputs
        : destinationRelations.outputs;
      const hasCenterDestination = destinationObjects.some((candidate) => candidate.id === selectedId);
      const fromPath = stage
        ?.querySelector(`.connections path[data-connection-key="${kind}-${id}"]`)
        ?.getAttribute('d');
      setFocusSwitch({
        key: handoffKey,
        fromId: selectedId,
        toId: id,
        kind,
        direction: kind === 'output' ? -1 : 1,
        phase: 'leaving',
        startedAt: performance.now(),
        incomingFrom: elementBox(selectedCard),
        fromPath,
      });
      window.clearTimeout(switchPhaseTimerRef.current);
      window.clearTimeout(switchTimerRef.current);
      switchPhaseTimerRef.current = window.setTimeout(() => {
        setFocusSwitch((current) => (
          current?.key === handoffKey ? { ...current, phase: 'entering' } : current
        ));
      }, columnEnterStartMs);
      switchTimerRef.current = window.setTimeout(() => {
        setFocusSwitch((current) => current?.key === handoffKey ? null : current);
      }, focusSwitchTransitionMs);
      setCenterExitHandoff({
        key: handoffKey,
        object,
        direction: kind === 'output' ? -1 : 1,
        hasDestination: hasCenterDestination,
        arrived: false,
        from: {
          card: elementBox(center),
          image: elementBox(image),
          title: {
            ...elementBox(title),
            fontSize: Number.parseFloat(getComputedStyle(title).fontSize),
          },
        },
      });
    } else {
      setCenterExitHandoff(null);
    }

    setIsReorganizing(true);
    onSelect(id);
  }, [focusSwitch, incomingLayout, isPreparingClose, object, onSelect, reducedMotion, selectedId]);

  const markCenterHandoffArrived = useCallback((handoffKey) => {
    setCenterExitHandoff((current) => (
      current && current.key === handoffKey && !current.arrived
        ? { ...current, arrived: true }
        : current
    ));
  }, []);

  useEffect(() => {
    if (!centerExitHandoff) return undefined;

    const handoffKey = centerExitHandoff.key;
    const timer = window.setTimeout(() => {
      if (centerExitHandoff.arrived) {
        setCenterExitHandoff((current) => (
          current?.key === handoffKey ? null : current
        ));
      } else {
        markCenterHandoffArrived(handoffKey);
      }
    }, centerExitHandoff.arrived ? 48 : 900);

    return () => window.clearTimeout(timer);
  }, [centerExitHandoff, markCenterHandoffArrived]);

  useEffect(() => () => {
    window.clearTimeout(closeTimerRef.current);
    window.clearTimeout(switchPhaseTimerRef.current);
    window.clearTimeout(switchTimerRef.current);
  }, []);

  const beginClose = useCallback(() => {
    if (isPreparingClose || focusSwitch) return;

    setIsPreparingClose(true);
    setCenterExitHandoff(null);
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      const closeHandoff = captureFocusedRelations(
        stageRef.current,
        object,
        `close-${selectedId}-${++handoffSequenceRef.current}`,
      );
      const center = stageRef.current?.querySelector('[data-center-anchor]');
      if (center) center.style.visibility = 'hidden';
      onClose(closeHandoff);
    }, reducedMotion ? 0 : 120);
  }, [focusSwitch, isPreparingClose, object, onClose, reducedMotion, selectedId]);

  const useTreeLayoutIds = false;

  return (
    <motion.section
      className={`focus-screen${isReorganizing ? ' is-reorganizing' : ''}${focusSwitch ? ' is-switching' : ''}${isPreparingClose ? ' is-preparing-close' : ''}${isPresent ? '' : ' is-closing'}`}
      data-switch-phase={focusSwitch?.phase || undefined}
      layoutScroll
      aria-label={`${object.name} details`}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1, transition: { duration: reducedMotion ? 0 : 0.24 } }}
    >
      <motion.button
        type="button"
        className="focus-backdrop"
        aria-hidden="true"
        tabIndex={-1}
        onClick={beginClose}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: isPreparingClose ? 0 : 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: fadeEase }}
      />
      <div className="focus-world" ref={stageRef}>
        <Connections
          state={connections}
          reducedMotion={reducedMotion}
          transitionKey={selectedId}
          shouldDraw={!focusSwitch || focusSwitch.phase !== 'leaving'}
          cascadeDelays={cascadeDelays}
          preservedConnectionKey={preservedConnectionKey}
          preservedConnectionId={preservedConnectionId}
          preservedConnectionPath={focusSwitch?.fromPath}
        />

        <div className="relation-group inputs-group">
          <motion.div layoutScroll className="relation-list" tabIndex="0" aria-label={`${object.name} ingredients`}>
            <div className="relation-track">
              <AnimatePresence initial={!reducedMotion} mode="popLayout" custom={focusSwitch?.direction || 0}>
                <motion.div
                  key={`${selectedId}-input-heading`}
                  className="relation-heading"
                  variants={columnExitVariants}
                  initial={reducedMotion
                    ? false
                    : focusSwitch
                      ? { opacity: 0, scale: 1, x: -focusSwitch.direction * 40, y: 0 }
                      : { opacity: 0, scale: 0.9, x: 0, y: -8 }}
                  animate={focusSwitch?.phase === 'leaving'
                    ? { opacity: 0, scale: 1, x: -focusSwitch.direction * 40, y: 0 }
                    : isPresent
                      ? { opacity: 1, scale: 1, x: 0, y: 0 }
                      : { opacity: 0, scale: 0.9, x: 0, y: -8 }}
                  exit="exit"
                  transition={reducedMotion ? { duration: 0 } : {
                    opacity: { duration: columnEnterDuration, ease: fadeEase },
                    x: sharedSpring,
                    y: sharedSpring,
                    scale: sharedSpring,
                  }}
                >
                  {inputs.length ? 'Made with' : 'Found on island'}
                </motion.div>
              </AnimatePresence>
              <AnimatePresence initial={!reducedMotion} mode="popLayout" custom={focusSwitch?.direction || 0}>
                {inputs.length ? inputs.map((input) => (
                  <RelationCard
                    object={input}
                    kind="input"
                    onSelect={selectRelation}
                    isCenterHandoff={centerHandoffId === input.id}
                    handoffArrived={handoffArrived}
                    isTreeHandoffTarget={openingHandoffIdSet.has(input.id)}
                    isViewPresent={isPresent}
                    useTreeLayoutIds={useTreeLayoutIds}
                    cardLayoutId={relationCardLayoutId(selectedId, 'input', input.id)}
                    imageLayoutId={relationImageLayoutId(selectedId, 'input', input.id)}
                    switchTransition={focusSwitch}
                    cascadeDelay={cascadeDelays[`input-${input.id}`] || 0}
                    key={`${selectedId}-input-${input.id}`}
                  />
                )) : (
                  <OriginCard
                    object={object}
                    reducedMotion={reducedMotion}
                    isViewPresent={isPresent}
                    switchTransition={focusSwitch}
                    cascadeDelay={cascadeDelays[`input-origin-${object.id}`] || 0}
                    key={`${selectedId}-origin-${object.id}`}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        <div className="focus-card-slot">
          <AnimatePresence initial={false} mode="sync">
            <FocusCardAnchor
              key={object.id}
              object={object}
              reducedMotion={reducedMotion}
              incomingLayout={incomingLayout}
              onIncomingComplete={finishIncomingLayout}
              isViewPresent={isPresent}
              useTreeLayoutIds={useTreeLayoutIds}
            >
              <motion.div
                className="focus-card-details"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: isPreparingClose ? 0 : 1 }}
                exit={{ opacity: 0, transition: { duration: 0.16, ease: fadeEase } }}
                transition={isPreparingClose
                  ? { duration: reducedMotion ? 0 : 0.1, ease: fadeEase }
                  : { duration: reducedMotion ? 0 : 0.24, delay: reducedMotion ? 0 : 0.2 }}
              >
                <div className="traits">{traits.map((trait) => <Trait trait={trait} key={trait.name} />)}</div>
                <CloseButton onClick={beginClose} label="Back to Craft Progress" />
              </motion.div>

              <div className="focus-art">
                <ObjectImage object={object} />
              </div>

              <div className="focus-copy">
                <h1 className="object-title focus-object-title">{object.name}</h1>
                <motion.div
                  className="focus-copy-body"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={isPreparingClose ? { opacity: 0, y: 4 } : { opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4, transition: { duration: 0.16, ease: fadeEase } }}
                  transition={reducedMotion
                    ? { duration: 0 }
                    : isPreparingClose
                      ? { opacity: { duration: 0.1, ease: fadeEase }, y: sharedSpring }
                      : { opacity: { duration: 0.28, delay: 0.24, ease: fadeEase }, y: { ...sharedSpring, delay: 0.24 } }}
                >
                  <div className="object-meta">
                    <span>{object.type}</span><i /> <span>{object.tier ? `Tier ${object.tier}` : 'Island find'}</span><i /> <Stars value={object.rating || 1} />
                  </div>
                  <div className="object-description">
                    <strong>{object.note || `A useful ${object.type.toLowerCase()} for your island craft system`}</strong>
                    <p>{object.description}</p>
                  </div>
                  <div className="focus-actions">
                    <button type="button" className="secondary-action" onClick={() => setActionState('craft')}>{actionState === 'craft' ? 'Ready to craft' : 'Craft again'}</button>
                    <button type="button" className="primary-action" onClick={() => setActionState('move')}>
                      <img src="/assets/move-icon.svg" alt="" />
                      {actionState === 'move' ? 'Placed on the island' : 'Move on the island'}
                    </button>
                  </div>
                </motion.div>
              </div>
            </FocusCardAnchor>
          </AnimatePresence>
        </div>

        <div className="relation-group outputs-group">
          <motion.div layoutScroll className="relation-list" tabIndex="0" aria-label={`Crafting options using ${object.name}`}>
            <div className="relation-track">
              <AnimatePresence initial={!reducedMotion} mode="popLayout" custom={focusSwitch?.direction || 0}>
                <motion.div
                  key={`${selectedId}-output-heading`}
                  className="relation-heading"
                  variants={columnExitVariants}
                  initial={reducedMotion
                    ? false
                    : focusSwitch
                      ? { opacity: 0, scale: 1, x: -focusSwitch.direction * 40, y: 0 }
                      : { opacity: 0, scale: 0.9, x: 0, y: -8 }}
                  animate={focusSwitch?.phase === 'leaving'
                    ? { opacity: 0, scale: 1, x: -focusSwitch.direction * 40, y: 0 }
                    : isPresent
                      ? { opacity: 1, scale: 1, x: 0, y: 0 }
                      : { opacity: 0, scale: 0.9, x: 0, y: -8 }}
                  exit="exit"
                  transition={reducedMotion ? { duration: 0 } : {
                    opacity: { duration: columnEnterDuration, ease: fadeEase },
                    x: sharedSpring,
                    y: sharedSpring,
                    scale: sharedSpring,
                  }}
                >
                  Use to craft
                </motion.div>
              </AnimatePresence>
              <AnimatePresence initial={!reducedMotion} mode="popLayout" custom={focusSwitch?.direction || 0}>
                {existingOutputs.map((output) => (
                  <RelationCard
                    object={output}
                    kind="output"
                    onSelect={selectRelation}
                    isCenterHandoff={centerHandoffId === output.id}
                    handoffArrived={handoffArrived}
                    isTreeHandoffTarget={openingHandoffIdSet.has(output.id)}
                    isViewPresent={isPresent}
                    useTreeLayoutIds={useTreeLayoutIds}
                    cardLayoutId={relationCardLayoutId(selectedId, 'output', output.id)}
                    imageLayoutId={relationImageLayoutId(selectedId, 'output', output.id)}
                    switchTransition={focusSwitch}
                    cascadeDelay={cascadeDelays[`output-${output.id}`] || 0}
                    key={`${selectedId}-output-${output.id}`}
                  />
                ))}
                {blueprints.map((blueprint, index) => (
                  <BlueprintCard
                    blueprint={blueprint}
                    index={existingOutputs.length + index}
                    reducedMotion={reducedMotion}
                    isViewPresent={isPresent}
                    switchTransition={focusSwitch}
                    cascadeDelay={cascadeDelays[`output-${blueprint.id}`] || 0}
                    key={`${selectedId}-blueprint-${blueprint.id}`}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
      <CenterExitOverlay
        key={`center-exit-${centerExitHandoff?.key || 'idle'}`}
        handoff={centerExitHandoff}
        reducedMotion={reducedMotion}
        onArrive={markCenterHandoffArrived}
      />
      <SwitchConnectorAnchor
        key={`switch-anchor-${focusSwitch?.key || 'idle'}`}
        transition={focusSwitch}
        reducedMotion={reducedMotion}
      />
    </motion.section>
  );
}

function DismissedView({ onOpen }) {
  return (
    <main className="dismissed-view">
      <button type="button" className="primary-action reopen-action" onClick={onOpen}>Open Craft Progress</button>
    </main>
  );
}

function App() {
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState('tree');
  const [selectedId, setSelectedId] = useState('stone-oven');
  const [treeReturnTarget, setTreeReturnTarget] = useState(null);
  const [returningIds, setReturningIds] = useState([]);
  const [openingHandoff, setOpeningHandoff] = useState(null);
  const [openingRevealKey, setOpeningRevealKey] = useState(null);
  const [closingHandoff, setClosingHandoff] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const returningTimerRef = useRef(0);
  const openingTimerRef = useRef(0);
  const openingRevealFrameRef = useRef(0);
  const openingRevealKeyRef = useRef(null);
  const handoffSequenceRef = useRef(0);

  const finishOpeningHandoff = useCallback((handoffKey) => {
    if (openingRevealKeyRef.current === handoffKey) return;

    window.clearTimeout(openingTimerRef.current);
    window.cancelAnimationFrame(openingRevealFrameRef.current);
    openingRevealKeyRef.current = handoffKey;
    setOpeningRevealKey(handoffKey);

    // Keep the finished overlay for two paint frames while the real cards take
    // ownership. Motion applies their zero-duration opacity on the next frame.
    openingRevealFrameRef.current = window.requestAnimationFrame(() => {
      openingRevealFrameRef.current = window.requestAnimationFrame(() => {
        setOpeningHandoff((current) => current?.key === handoffKey ? null : current);
        setOpeningRevealKey((current) => current === handoffKey ? null : current);
        if (openingRevealKeyRef.current === handoffKey) openingRevealKeyRef.current = null;
      });
    });
  }, []);

  const openObject = useCallback((id) => {
    if (!objects[id]) return;
    window.clearTimeout(returningTimerRef.current);
    window.clearTimeout(openingTimerRef.current);
    window.cancelAnimationFrame(openingRevealFrameRef.current);
    const handoff = captureTreeRelations(id, `open-${id}-${++handoffSequenceRef.current}`);
    openingRevealKeyRef.current = null;
    setOpeningRevealKey(null);
    setReturningIds([]);
    setClosingHandoff(null);
    setOpeningHandoff(handoff);
    setTreeReturnTarget(null);
    setSelectedId(id);
    setView('focus');
    if (handoff) {
      openingTimerRef.current = window.setTimeout(() => {
        finishOpeningHandoff(handoff.key);
      }, 1200);
    }
  }, [finishOpeningHandoff]);

  const finishClosingHandoff = useCallback((handoffKey) => {
    window.clearTimeout(returningTimerRef.current);
    setClosingHandoff((current) => current?.key === handoffKey ? null : current);
    setReturningIds([]);
  }, []);

  const returnToTree = useCallback((closeHandoff) => {
    const selectedObject = getObject(selectedId);
    const relatedOutputs = selectedObject
      ? [...(selectedObject.outputs || []), ...outputsFor(selectedId).map((output) => output.id)]
      : [];
    const nextReturningIds = [...new Set([
      selectedId,
      ...(selectedObject?.madeWith || []),
      ...relatedOutputs,
    ])];

    window.clearTimeout(returningTimerRef.current);
    window.clearTimeout(openingTimerRef.current);
    window.cancelAnimationFrame(openingRevealFrameRef.current);
    openingRevealKeyRef.current = null;
    setOpeningRevealKey(null);
    setOpeningHandoff(null);
    setClosingHandoff(closeHandoff);
    setReturningIds(nextReturningIds);
    setTreeReturnTarget(selectedId);
    setView('tree');
    returningTimerRef.current = window.setTimeout(() => {
      setClosingHandoff((current) => current?.key === closeHandoff?.key ? null : current);
      setReturningIds([]);
    }, closeHandoff ? 1200 : 720);
  }, [selectedId]);

  useEffect(() => () => {
    window.clearTimeout(returningTimerRef.current);
    window.clearTimeout(openingTimerRef.current);
    window.cancelAnimationFrame(openingRevealFrameRef.current);
  }, []);

  if (dismissed) return <DismissedView onOpen={() => setDismissed(false)} />;

  return (
    <LayoutGroup id="marble-craft-progress">
      <div className="app-shell">
        <AnimatePresence initial={false} mode="sync">
          {view === 'tree' ? (
            <TreeView
              key="tree"
              focusTargetId={treeReturnTarget}
              returningIds={returningIds}
              isReceiving={Boolean(closingHandoff)}
              onSelect={openObject}
              onDismiss={() => setDismissed(true)}
            />
          ) : (
            <FocusView
              key="focus"
              selectedId={selectedId}
              onSelect={setSelectedId}
              onClose={returnToTree}
              openingHandoffIds={openingHandoff && openingRevealKey !== openingHandoff.key
                ? openingHandoff.items.map((item) => item.id)
                : []}
            />
          )}
        </AnimatePresence>
        <ObjectHandoffOverlay
          key={openingHandoff?.key || 'opening-idle'}
          handoff={openingHandoff}
          reducedMotion={reducedMotion}
          onComplete={finishOpeningHandoff}
        />
        <ObjectHandoffOverlay
          key={closingHandoff?.key || 'closing-idle'}
          handoff={closingHandoff}
          reducedMotion={reducedMotion}
          onComplete={finishClosingHandoff}
        />
      </div>
    </LayoutGroup>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
