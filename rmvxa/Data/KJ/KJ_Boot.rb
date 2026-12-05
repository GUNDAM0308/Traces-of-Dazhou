# encoding: utf-8
# KJ_Boot.rb
# 把这一整段贴进 RPG Maker VX Ace 的「脚本编辑器」，
# 位置放在最后一项 Main 的上面，命名为 KJ_Boot。
# 它只做三件事：载入 Data/KJ 下的插件、设中文字体、把「新游戏」接到一个下午。

module KJ
  ROOT = Dir.pwd

  def self.load_plugins
    files = %w[
      KJ_Json KJ_TextLayout KJ_Story KJ_Clock KJ_TimeCost KJ_Record
      KJ_ChoiceOnce KJ_InnerVoice KJ_Route KJ_Epilogue KJ_Stage
      KJ_Windows KJ_Scene
    ]
    files.each do |name|
      load(File.join(ROOT, "Data", "KJ", "#{name}.rb"))
    end
  end
end

KJ.load_plugins

Font.default_name = ["Microsoft YaHei", "SimHei", "VL Gothic"]
Font.default_size = 22

class Scene_Title
  alias kj_command_new_game command_new_game
  def command_new_game
    SceneManager.call(KJ::Scene_KJGame)
  end

  alias kj_command_continue command_continue
  def command_continue
    # 这个下午没有读档：继续游戏不提供入口。
  end
end
