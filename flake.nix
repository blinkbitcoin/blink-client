{
  description = "Blink Client";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }: 
  let
    systems = [ "x86_64-linux" "aarch64-darwin" "x86_64-darwin" ];
    forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f system);
  in {
    devShells = forAllSystems (system:
      let
        pkgs = import nixpkgs { inherit system; };
      in {
        default = pkgs.mkShell {
          buildInputs = [
            pkgs.nodejs_26
            # The same pnpm major as packageManager, so `pnpm store path` (what CI caches)
            # names the store the install writes to.
            pkgs.pnpm_10
            pkgs.vendir
          ];
        };
      }
    );
  };
}
