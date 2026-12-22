import { buildContacts, defaultContacts } from "../lib/contacts";

describe("contactos de WhatsApp", () => {
  test("los contactos existentes son visibles por defecto", () => {
    expect(defaultContacts.every((contact) => contact.visible === true)).toBe(true);

    const contacts = buildContacts([
      { id: "a", name: "Carolina", phone: "0984617873", position: 1 },
      { id: "b", name: "María", phone: "0995768770", position: 2, visible: false },
    ]);

    expect(contacts).toHaveLength(2);
    expect(contacts[0].visible).toBe(true);
    expect(contacts[1].visible).toBe(false);
  });

  test("mantiene ocultos los contactos desactivados para que el admin pueda gestionarlos", () => {
    const contacts = buildContacts([
      { id: "a", name: "Rocío", phone: "0999033418", position: 1, visible: false },
    ]);

    expect(contacts).toHaveLength(1);
    expect(contacts[0].visible).toBe(false);
  });
});
