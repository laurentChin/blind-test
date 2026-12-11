import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import PropTypes from "prop-types";

import {
  MIN_TIMER_SECONDS,
  MAX_TIMER_SECONDS,
} from "@components/ChallengeTimerConfig/ChallengeTimerConfig";
import { DEFAULT_ALMOST_POINTS } from "@components/AnswerScoreConfig/AnswerScoreConfig";
import { useConfirmAction } from "@/hooks/useConfirmAction";
import Button from "@design-system/Button/Button";
import CardThemeSelection from "@design-system/CardThemeSelection/CardThemeSelection";
import FormField from "@design-system/FormField/FormField";
import FormSwitch from "@design-system/FormSwitch/FormSwitch";
import Icon from "@design-system/Icon/Icon";
import { illustrationOf } from "@design-system/ImageTheme/ImageTheme";
import { MIN_TRACKS } from "@pages/Master/ConfigureSession";

import "@design-system/effects/motion.css";
import "@pages/EverybodyPlays/SettingsPanel.css";

const MAX_TRACKS = 60;

const NUMBER_FIELDS = [
  {
    name: "totalTracks",
    label: "Nombre de musiques",
    min: MIN_TRACKS,
    max: MAX_TRACKS,
  },
  {
    name: "timerSeconds",
    label: "Délai pour répondre",
    unit: "secondes",
    min: MIN_TIMER_SECONDS,
    max: MAX_TIMER_SECONDS,
  },
];

const errorOf = ({ min, max }, value) => {
  const number = value === "" ? NaN : Number(value);

  return Number.isInteger(number) && number >= min && number <= max
    ? ""
    : `Entre ${min} et ${max}`;
};

const draftOf = ({ totalTracks, timerSeconds, almostPoints }) => ({
  totalTracks: String(totalTracks),
  timerSeconds: String(timerSeconds),
  mustFindBoth: almostPoints === 0,
});

/**
 * The settings of the game, in a panel that slides over the screen under the
 * top bar. Nothing is saved field by field: the screen asks `save()` (through
 * the ref) when the panel closes or the theme is to change, which resolves
 * `false` when a value is wrong or the playlist could not be rebuilt.
 */
const SettingsPanel = forwardRef(function SettingsPanel(
  { open, settings, theme, onSave, onChangeTheme, onCancelGame },
  ref,
) {
  const title = useRef();
  const [draft, setDraft] = useState(() => draftOf(settings));
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { run: confirmCancel, isArmed } = useConfirmAction();

  // Each opening starts from the settings in force.
  useEffect(() => {
    if (!open) return;

    setDraft(draftOf(settings));
    setErrors({});
    setSaveError("");
    title.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useImperativeHandle(ref, () => ({
    async save() {
      const found = Object.fromEntries(
        NUMBER_FIELDS.map((field) => [
          field.name,
          errorOf(field, draft[field.name]),
        ]),
      );
      setErrors(found);
      setSaveError("");
      if (Object.values(found).some(Boolean)) return false;

      setIsSaving(true);

      try {
        await onSave({
          totalTracks: Number(draft.totalTracks),
          timerSeconds: Number(draft.timerSeconds),
          almostPoints: draft.mustFindBoth ? 0 : DEFAULT_ALMOST_POINTS,
        });
        return true;
      } catch (error) {
        setSaveError(error.message);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
  }));

  return (
    <section
      className="settings-panel"
      aria-labelledby="settings-panel-title"
      data-open={open || undefined}
      inert={!open}
    >
      <div className="settings-panel-content">
        <h1
          id="settings-panel-title"
          ref={title}
          tabIndex={-1}
          className="setup-step-title"
        >
          Réglages de la partie
        </h1>
        <div
          role="group"
          aria-labelledby="settings-panel-theme"
          className="settings-panel-theme"
        >
          <h2 id="settings-panel-theme">Thème</h2>
          <CardThemeSelection
            layout="horizontal"
            theme={illustrationOf(theme.illustration)}
            title={theme.name}
            action="Modifier"
            selected
            data-testid="change-theme-btn"
            onClick={onChangeTheme}
          />
        </div>
        {NUMBER_FIELDS.map(({ name, label, unit, min, max }) => (
          <FormField
            key={name}
            className="settings-panel-number"
            label={label}
            unit={unit}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            clearable={false}
            data-testid={`setting-${name}-input`}
            value={draft[name]}
            error={errors[name]}
            onChange={({ currentTarget }) =>
              setDraft({ ...draft, [name]: currentTarget.value })
            }
          />
        ))}
        <div>
          <FormSwitch
            label="Les joueurs doivent trouver le titre et l’artiste"
            data-testid="setting-mustFindBoth-switch"
            checked={draft.mustFindBoth}
            onChange={({ currentTarget }) =>
              setDraft({ ...draft, mustFindBoth: currentTarget.checked })
            }
          />
        </div>
        <p role="status" className="settings-panel-status">
          {isSaving && "Mise à jour de la playlist…"}
        </p>
        {saveError && (
          <p className="settings-panel-error" role="alert">
            {saveError}
          </p>
        )}
      </div>
      <footer className="settings-panel-footer">
        {/* A cube that rolls forward: its front face asks, its top face
            confirms. Only the face in sight can be reached. */}
        <div className="settings-panel-cube">
          <div
            className="settings-panel-cube-body"
            data-armed={isArmed || undefined}
          >
            <Button
              variant="destructive"
              data-testid="cancel-game-btn"
              iconLeft={<Icon name="close" />}
              inert={isArmed}
              onClick={() => confirmCancel(onCancelGame)}
            >
              Annuler la partie
            </Button>
            <Button
              variant="destructive"
              data-testid="confirm-cancel-game-btn"
              iconLeft={<Icon name="close" />}
              inert={!isArmed}
              onClick={() => confirmCancel(onCancelGame)}
            >
              Confirmer l’annulation
            </Button>
          </div>
        </div>
      </footer>
    </section>
  );
});

SettingsPanel.propTypes = {
  open: PropTypes.bool.isRequired,
  settings: PropTypes.shape({
    totalTracks: PropTypes.number,
    timerSeconds: PropTypes.number,
    almostPoints: PropTypes.number,
  }).isRequired,
  theme: PropTypes.shape({
    name: PropTypes.string,
    illustration: PropTypes.string,
  }).isRequired,
  onSave: PropTypes.func.isRequired,
  onChangeTheme: PropTypes.func.isRequired,
  onCancelGame: PropTypes.func.isRequired,
};

export { SettingsPanel };
