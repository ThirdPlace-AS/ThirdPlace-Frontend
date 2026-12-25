// Add review 2026-12-15: «Lagre endringer» on an experience said
// «Endringene er lagret» but changed nothing. updateExperience replaces what
// the form owns and keeps the rest (who is going, the host, its chat).
import { afterEach, describe, expect, it } from "@jest/globals";

import { chatById, experienceById, experiences, places } from "@/fixtures";
import {
  createExperience,
  resetCreated,
  updateExperience,
  type NewExperienceInput,
} from "@/fixtures/created";

afterEach(() => resetCreated());

const INPUT: NewExperienceInput = {
  title: "Brettspillkveld",
  about: "Enkle spill og te.",
  category: "Sosialt",
  area: places[0]!.name,
  meetingPoint: "",
  photos: experiences[0]!.photos,
  date: "2026-12-20",
  startTime: "18:00",
  duration: "2 timer",
  repeat: "Gjentas ikke",
  capacity: 8,
  priceNok: 0,
  access: "Alle",
  cancellation: "Gratis frem til 24 t før",
  vibes: ["Koselig"],
  energy: null,
  languages: ["Norsk"],
  included: [],
  steps: [],
};

describe("updateExperience", () => {
  it("saves the edited fields in place and keeps the rest", () => {
    const id = createExperience(INPUT);
    const before = experienceById(id)!;
    const host = before.host;
    before.going = 3;
    updateExperience(id, {
      ...INPUT,
      title: "Brettspill og te",
      startTime: "19:15",
      capacity: 12,
      priceNok: 50,
    });
    const after = experienceById(id)!;
    expect(after).toBe(before);
    expect(after.title).toBe("Brettspill og te");
    expect(after.when).toMatch(/19\.15$/);
    expect(after.capacity).toBe(12);
    expect(after.priceNok).toBe(50);
    expect(after.going).toBe(3);
    expect(after.host).toBe(host);
    expect(chatById(`cx${id.slice(2)}`)?.name).toBe("Brettspill og te");
  });

  it("does nothing for an unknown id", () => {
    expect(() => updateExperience("nope", INPUT)).not.toThrow();
  });
});
