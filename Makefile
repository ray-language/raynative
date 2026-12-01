# RayNative — common tasks. `make` (or `make help`) lists them.

APP     := RayNative
IOS     := $(APP)-ios
DEVICE  ?=

.DEFAULT_GOAL := help
.PHONY: help run test test-native fmt icon bundle-ios ios-lib ios-device install-ios

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  %-14s %s\n", $$1, $$2}'

run: ## The app in a desktop window (the system bars answer Err there: the page draws its own)
	ray run

test: ## Tests against the headless std/ui backend
	RAY_UI_BACKEND=headless ray test

test-native: ## The same tests as native binaries
	RAY_UI_BACKEND=headless ray test --native

fmt: ## Check the formatting
	ray fmt src tests scripts

icon: ## Render assets/icon.png
	rm -f .make-icon && ray build --native --release scripts/make-icon.ray -o .make-icon && ./.make-icon && rm -f .make-icon

bundle-ios: ## (Re)generate the Xcode project in RayNative-ios/ (signing team: App.xcconfig)
	ray bundle --ios

ios-lib: ## Rebuild the iPhone static library after a code change (Xcode project untouched)
	ray build --native --lib --release --target aarch64-apple-ios -o $(IOS)/libs/libray_app.a

ios-device: ## Build the signed app for a device (DerivedData under RayNative-ios/build)
	cd $(IOS) && xcodebuild -project $(APP).xcodeproj -scheme $(APP) -configuration Debug \
		-destination 'generic/platform=iOS' -derivedDataPath build -allowProvisioningUpdates build

install-ios: ios-device ## Install and launch on a connected iPhone: make install-ios DEVICE=<id from devicectl>
	xcrun devicectl device install app --device $(DEVICE) $(IOS)/build/Build/Products/Debug-iphoneos/$(APP).app
	xcrun devicectl device process launch --device $(DEVICE) org.raylang.raynative
