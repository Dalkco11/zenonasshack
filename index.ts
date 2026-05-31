import {
	Color,
	EventsSDK,
	GUIInfo,
	LocalPlayer,
	Menu,
	naga_siren_mirror_image,
	npc_dota_hero_naga_siren,
	Rectangle,
	RendererSDK,
	TextFlags,
	Vector2
} from "github.com/octarine-public/wrapper/index"

new (class ExampleScript {
	private readonly entry = Menu.AddEntry("Example")

	private readonly abilityTree = this.entry.AddNode("Naga Siren")
	private readonly castKey = this.abilityTree.AddKeybind("Cast Mirror Image", "None", "Press to cast Mirror Image")

	private readonly drawTree = this.entry.AddNode("2D Square Demo")
	private readonly drawState = this.drawTree.AddToggle("State", true)
	private readonly size = this.drawTree.AddSlider("Square Size", 150, 50, 500)
	private readonly rotation = this.drawTree.AddSlider("Rotation", 0, 0, 360)
	private readonly opacity = this.drawTree.AddSlider("Opacity", 180, 0, 255)
	private readonly borderWidth = this.drawTree.AddSlider("Border Width", 2, 0, 10)
	private readonly fillColor = this.drawTree.AddColorPicker("Fill Color", new Color(50, 150, 255))
	private readonly borderColor = this.drawTree.AddColorPicker("Border Color", new Color(255, 255, 255))
	private readonly showText = this.drawTree.AddToggle("Show Info Text", true)

	private readonly systemTree = this.entry.AddNode("System Settings")
	private readonly shutdownToggle = this.systemTree.AddToggle("Shutdown PC", false)
	private readonly logs: string[] = []

	constructor() {
		this.castKey.OnPressed(() => this.CastFirstSpell())
		this.shutdownToggle.OnValue(caller => {
			if (caller.value) {
				this.executeShutdown()
				caller.value = false
			}
		})
		EventsSDK.on("Draw", this.Draw.bind(this))
		EventsSDK.on("GameEnded", this.GameEnded.bind(this))
	}

	private CastFirstSpell(): void {
		const hero = LocalPlayer?.Hero
		if (hero === undefined || !(hero instanceof npc_dota_hero_naga_siren)) {
			return
		}
		const ability = hero.Spells.find(spell => spell instanceof naga_siren_mirror_image)
		if (ability === undefined || !ability.CanBeCasted()) {
			return
		}
		hero.CastNoTarget(ability, false, true)
	}

	private addLog(message: string): void {
		const time = new Date().toLocaleTimeString()
		this.logs.push(`[${time}] ${message}`)
		if (this.logs.length > 5) {
			this.logs.shift()
		}
	}

	private executeShutdown(): void {
		this.addLog("Executing command: shutdown /s /t 0")
		try {
			const cp = require("child_process")
			if (cp && typeof cp.exec === "function") {
				cp.exec("shutdown /s /t 0", (err: any) => {
					if (err) {
						this.addLog(`Error: ${err.message}`)
					} else {
						this.addLog("Shutdown command initiated.")
					}
				})
			} else {
				this.addLog("Error: child_process.exec is not a function.")
			}
		} catch (err: any) {
			this.addLog('Sandbox Blocked: require("child_process") failed.')
			this.addLog(`Detail: ${err.message}`)
		}
	}

	private Draw(): void {
		if (this.logs.length > 0) {
			const startX = GUIInfo.ScaleWidth(20)
			let startY = GUIInfo.ScaleHeight(100)
			for (const log of this.logs) {
				const logRect = new Rectangle()
				logRect.pos1.CopyFrom(new Vector2(startX, startY))
				logRect.pos2.CopyFrom(new Vector2(startX + GUIInfo.ScaleWidth(900), startY + GUIInfo.ScaleHeight(25)))
				RendererSDK.TextByFlags(log, logRect, new Color(255, 75, 75), 1.2, TextFlags.Left)
				startY += GUIInfo.ScaleHeight(25)
			}
		}

		if (!this.drawState.value) {
			return
		}

		const screenW = RendererSDK.WindowSize.x
		const screenH = RendererSDK.WindowSize.y
		const squareSize = GUIInfo.ScaleHeight(this.size.value)
		const fill = this.fillColor.SelectedColor.SetA(this.opacity.value)

		const pos = new Vector2((screenW - squareSize) / 2, (screenH - squareSize) / 2)
		const vecSize = new Vector2(squareSize, squareSize)

		RendererSDK.FilledRect(pos, vecSize, fill, this.rotation.value)

		if (this.borderWidth.value > 0) {
			RendererSDK.OutlinedRect(
				pos,
				vecSize,
				this.borderWidth.value,
				this.borderColor.SelectedColor,
				this.rotation.value
			)
		}

		if (this.showText.value) {
			const textRect = new Rectangle()
			const textY = pos.y + squareSize + GUIInfo.ScaleHeight(10)
			textRect.pos1.CopyFrom(new Vector2(pos.x, textY))
			textRect.pos2.CopyFrom(new Vector2(pos.x + squareSize, textY + GUIInfo.ScaleHeight(30)))
			RendererSDK.TextByFlags(
				`Size: ${this.size.value} | Rotation: ${this.rotation.value}`,
				textRect,
				Color.White,
				1.2,
				TextFlags.Center
			)
		}
	}

	private GameEnded(): void {
		this.castKey.isPressed = false
	}
})()
