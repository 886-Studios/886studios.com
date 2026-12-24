// Standard HTML attributes missing from Astro's JSX definitions.
declare namespace astroHTML.JSX {
  // https://html.spec.whatwg.org/multipage/forms.html#attr-form-rel
  interface FormHTMLAttributes {
    rel?: string | null;
  }

  // https://html.spec.whatwg.org/multipage/scripting.html#attr-script-blocking
  interface ScriptHTMLAttributes {
    blocking?: "render";
  }
}
