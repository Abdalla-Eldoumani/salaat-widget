import { useState } from 'react';
import type {
  CalculationMethodName,
  DockEdge,
  HighLatitudeRuleName,
  LocationResult,
  MadhabName,
  SalaatSettings,
  UpdateSetting,
} from '../../types';
import { HIGH_LATITUDE } from '../../lib/constants';
import { cityLabel, findCity } from '../../lib/cities';
import { formatLocationName, suggestMethod } from '../../lib/location';
import { usePrayerTimes } from '../../hooks/usePrayerTimes';
import Preview from '../sky/Preview';
import CalculationFields from '../ui/CalculationFields';
import LocationStep from './LocationStep';
import PlacementStep from './PlacementStep';
import StepFrame from './StepFrame';

interface OnboardingProps {
  settings: SalaatSettings;
  onUpdate: UpdateSetting;
  geoLocation: LocationResult | null;
  geoDetecting: boolean;
  geoError: string | null;
  onGeoDetect: () => Promise<void>;
}

const STEP_COUNT = 3;

export default function Onboarding({ settings, onUpdate, geoLocation, geoDetecting, geoError, onGeoDetect }: OnboardingProps) {
  // A step number of 3 means the last write of a finished setup was lost; show the last step.
  const [step, setStep] = useState(Math.min(settings.onboardingStep, STEP_COUNT - 1));

  const [manual, setManual] = useState(false);
  // Empty until the user picks, so a default never gets saved as if it were a choice.
  const [city, setCity] = useState(findCity(settings.locationName) ? settings.locationName : '');

  const chosenCity = findCity(city);
  const country = manual ? chosenCity?.countryCode : geoLocation?.countryCode;

  // The country suggests a method until the user picks one.
  const [pickedMethod, setPickedMethod] = useState<CalculationMethodName | null>(null);
  const suggestedMethod = suggestMethod(country);
  const method = pickedMethod ?? suggestedMethod ?? settings.calculationMethod;
  const [madhab, setMadhab] = useState<MadhabName>(settings.madhab);
  const [highLatitudeRule, setHighLatitudeRule] = useState<HighLatitudeRuleName>(settings.highLatitudeRule);

  const [dockEdge, setDockEdge] = useState<DockEdge>(settings.dockEdge);

  const latitude = manual ? (chosenCity?.lat ?? settings.latitude) : (geoLocation?.latitude ?? settings.latitude);
  const longitude = manual ? (chosenCity?.lon ?? settings.longitude) : (geoLocation?.longitude ?? settings.longitude);
  const timeZone = manual ? chosenCity?.timeZone : undefined;

  // What the widget would show with the answers so far.
  const view = usePrayerTimes({ latitude, longitude, timeZone, method, madhab, highLatitudeRule });

  async function goTo(next: number) {
    await onUpdate('onboardingStep', next);
    setStep(next);
  }

  async function saveLocation() {
    if (manual) {
      if (!chosenCity) return;
      await onUpdate('latitude', chosenCity.lat);
      await onUpdate('longitude', chosenCity.lon);
      await onUpdate('locationName', cityLabel(chosenCity));
      await onUpdate('autoDetectLocation', false);
    } else {
      if (!geoLocation) return;
      await onUpdate('latitude', geoLocation.latitude);
      await onUpdate('longitude', geoLocation.longitude);
      await onUpdate('locationName', formatLocationName(geoLocation));
      await onUpdate('autoDetectLocation', true);
    }
    await goTo(1);
  }

  async function saveMethod() {
    await onUpdate('calculationMethod', method);
    await onUpdate('madhab', madhab);
    await onUpdate('highLatitudeRule', highLatitudeRule);
    await goTo(2);
  }

  async function finish() {
    await onUpdate('dockEdge', dockEdge);
    await onUpdate('onboardingStep', STEP_COUNT);
    await onUpdate('onboardingComplete', true);
  }

  const hasPlace = manual ? Boolean(chosenCity) : Boolean(geoLocation);
  const placeName = manual ? (chosenCity?.name ?? '') : (geoLocation?.city ?? '');

  let screen;
  if (step === 0) {
    screen = (
      <StepFrame
        key={0}
        step={1}
        total={STEP_COUNT}
        title="Where are you?"
        intro="Prayer times follow the sun, so they depend on your place. The strip above is today's sky there, from midnight to midnight."
        onContinue={saveLocation}
        continueDisabled={!hasPlace}
      >
        <LocationStep
          geoLocation={geoLocation}
          geoDetecting={geoDetecting}
          geoError={geoError}
          onGeoDetect={onGeoDetect}
          manual={manual}
          setManual={setManual}
          city={city}
          setCity={setCity}
        />
      </StepFrame>
    );
  } else if (step === 1) {
    screen = (
      <StepFrame
        key={1}
        step={2}
        total={STEP_COUNT}
        title="Method and madhab"
        intro="Pick what your mosque uses, and watch the strip."
        onBack={() => goTo(0)}
        onContinue={saveMethod}
      >
        <CalculationFields
          method={method}
          onMethod={setPickedMethod}
          madhab={madhab}
          onMadhab={setMadhab}
          rule={highLatitudeRule}
          onRule={setHighLatitudeRule}
          ruleHint={
            Math.abs(latitude) > HIGH_LATITUDE
              ? "Your location is above 48° latitude. Fajr and Isha may need adjustment in summer. Automatic uses the seventh of the night at this latitude. Compare it with your mosque's timetable, above all before you fast."
              : undefined
          }
        />
      </StepFrame>
    );
  } else {
    screen = (
      <StepFrame
        key={2}
        step={3}
        total={STEP_COUNT}
        title="Place on the screen"
        intro="You can drag it to another side at any time."
        onBack={() => goTo(1)}
        onContinue={finish}
        continueLabel="Finish"
      >
        <PlacementStep view={view} dockEdge={dockEdge} setDockEdge={setDockEdge} />
      </StepFrame>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Preview view={hasPlace ? view : null} place={placeName} timeFormat={settings.timeFormat} timeZone={timeZone} />
      {screen}
    </div>
  );
}
