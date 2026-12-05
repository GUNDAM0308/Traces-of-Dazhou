# encoding: utf-8
# KJ_Scene.rb - 90 分钟切面的主场景与尾声
module KJ
  class Director
    def initialize(scene, steps)
      @scene = scene
      @steps = steps
      @i = 0
    end

    def run
      while @i < @steps.length
        step = @steps[@i]
        @i += 1
        case step[0]
        when :at
          @scene.clock.minute = step[1] if @scene.clock.minute < step[1]
        when :score
          @scene.stage.set_score(step[1], step[2] || "第三节")
        when :record
          @scene.add_record(step[1], step[2], step[3], self)
          return
        when :text
          @scene.play_text(step[1], self)
          return
        when :ending
          @scene.show_ending(step[1])
          return
        end
      end
    end

    def resume
      run
    end
  end

  class Scene_KJGame < Scene_Base
    attr_reader :clock, :stage, :record

    def start
      $game_system = Game_System.new if $game_system.nil?
      super
      @story = Story.new(File.join(Dir.pwd, "Data", "story.json"))
      @clock = Clock.new(@story.start_minute)
      @record = Record.new
      @stage = Stage.new(@story)
      @clock_window = Window_KJClock.new(@clock, @record)
      @clock_window.z = 150
      @message = Window_KJMessage.new
      @message.z = 100

      @state = :lines
      @queue = []
      @continuation = nil
      @visited = {}
      @busy = false
      @free_frames = 0
      @pa_done = false
      @choice_tax_frames = 0
      @confirm_tax_frames = 0
      @pending = nil
      @route = nil

      play_text("intro", :free)
    end

    def terminate
      @stage.dispose if @stage
      @clock_window.dispose if @clock_window
      @message.dispose if @message
      close_choice
      close_confirm
      @cutin.dispose if @cutin
      super
    end

    def update
      super
      @clock_window.update if @clock_window
      case @state
      when :lines
        @message.update
        if Input.trigger?(:C)
          finish_lines unless @message.next_page
        end
      when :free
        update_free
      when :choice
        update_choice
      when :confirm
        update_confirm
      when :cutin
        update_cutin
      end
    end

    def play_text(id, continuation)
      @queue = @story.lines(id).dup
      @continuation = continuation
      @state = :lines
      if @queue.empty?
        finish_lines
      else
        @message.set_line(@queue.shift)
      end
    end

    def add_record(kind, place, who, continuation)
      entry = @record.add(kind, @clock.hhmm, place, who)
      @clock_window.refresh
      if kind == "到场"
        continuation.resume
        return
      end
      @cutin = Window_KJRecord.new(entry)
      @cutin.z = 300
      @cutin_frames = 0
      @cutin_continuation = continuation
      @state = :cutin
      begin
        Audio.se_play("Audio/SE/Book1", 80, 100)
      rescue
      end
    end

    def show_ending(key)
      @state = :ending
      Scene_KJEnding.pending = Epilogue.lines(@story, key, @record)
      SceneManager.call(Scene_KJEnding)
    end

    private

    def finish_lines
      @message.hide
      cont = @continuation
      @continuation = nil
      if cont.respond_to?(:resume)
        cont.resume
      else
        enter_state(cont)
      end
    end

    def enter_state(state)
      case state
      when :free
        @state = :free
        @busy = false
        @free_frames = 0
        start_choice if @clock.minute >= @story.choice_minute
      when :choice_open
        open_choice
      else
        @state = state
      end
    end

    def update_free
      @stage.update
      @free_frames += 1
      if @free_frames >= 360
        @free_frames = 0
        @clock.advance(1)
      end
      if @clock.minute >= 890 && !@pa_done
        @pa_done = true
        @stage.set_score("17:15")
        play_text("pa", :free)
        return
      end
      if @clock.minute >= @story.choice_minute
        start_choice
        return
      end
      if Input.trigger?(:C)
        loc = @stage.near_location
        visit(loc) if loc
      end
    end

    def visit(loc)
      return if @busy
      cost = TimeCost.for_location(loc)
      if @clock.minute + cost >= @story.choice_minute
        start_choice
        return
      end
      @busy = true
      @clock.advance(cost)
      @visited[loc["id"]] = true
      play_text(loc["text"], :free)
    end

    def start_choice
      return if @state == :lines || @state == :choice || @state == :confirm
      @clock.minute = @story.choice_minute if @clock.minute < @story.choice_minute
      @stage.set_score("17:15")
      play_text("choice_prompt", :choice_open)
    end

    def open_choice
      @state = :choice
      @choice_window = Window_KJChoice.new
      @choice_window.z = 200
      @choice_window.set_handler(:ok, method(:on_choice_ok))
      @choice_window.set_handler(:cancel, method(:on_choice_cancel))
      @choice_window.active = true
      @choice_tax_frames = 0
    end

    def on_choice_ok
      return unless @state == :choice
      @pending = @choice_window.current_data
      close_choice
      open_confirm
    end

    def on_choice_cancel
      # 不选就是留下：把选择窗口重新聚焦，不额外扣时间
    end

    def update_choice
      return unless @choice_window
      @choice_window.update
      return unless @state == :choice
      @choice_tax_frames += 1
      if @choice_tax_frames >= 600
        @choice_tax_frames = 0
        @clock.advance(1)
        commit_choice(:stay) if @clock.minute >= 895
      end
    end

    def open_confirm
      @state = :confirm
      @confirm_prompt = Window_KJPrompt.new("走过去，就看不到这个球了。")
      @confirm_prompt.z = 210
      @confirm_window = Window_KJConfirm.new
      @confirm_window.z = 220
      @confirm_window.set_handler(:ok, method(:on_confirm_ok))
      @confirm_window.set_handler(:cancel, method(:on_confirm_cancel))
      @confirm_window.active = true
      @confirm_tax_frames = 0
    end

    def on_confirm_ok
      return unless @state == :confirm
      case @confirm_window.current_data
      when :go
        close_confirm
        commit_choice(@pending)
      when :think
        @clock.advance(1)
        close_confirm
        if @clock.minute >= 895
          commit_choice(:stay)
        else
          open_choice
        end
      end
    end

    def on_confirm_cancel
      close_confirm
      if @clock.minute >= 895
        commit_choice(:stay)
      else
        open_choice
      end
    end

    def update_confirm
      return unless @confirm_window
      @confirm_window.update
      return unless @state == :confirm
      @confirm_tax_frames += 1
      if @confirm_tax_frames >= 600
        @confirm_tax_frames = 0
        @clock.advance(1)
        if @clock.minute >= 895
          close_confirm
          commit_choice(:stay)
        end
      end
    end

    def close_choice
      if @choice_window
        @choice_window.dispose
        @choice_window = nil
      end
    end

    def close_confirm
      if @confirm_prompt
        @confirm_prompt.dispose
        @confirm_prompt = nil
      end
      if @confirm_window
        @confirm_window.dispose
        @confirm_window = nil
      end
    end

    def commit_choice(route)
      close_choice
      close_confirm
      @message.hide
      @route = route
      @state = :route
      @director = Director.new(self, route_steps(route))
      @director.run
    end

    def route_steps(route)
      case route
      when :stay
        [
          [:at, 892], [:text, "stay_01"],
          [:at, 893], [:text, "stay_02"],
          [:at, 894], [:score, "17:17"], [:text, "stay_03"],
          [:at, 896], [:text, "stay_04"],
          [:at, 903], [:text, "stay_05"],
          [:at, 904], [:text, "stay_06"], [:score, "19:17", "终场"],
          [:at, 904], [:record, "到场", "篮球场", "体育委员"],
          [:at, 905], [:text, "stay_07"],
          [:at, 906], [:text, "stay_08"],
          [:at, 910], [:text, "stay_09"],
          [:at, 930], [:ending, "stay"]
        ]
      when :go
        [
          [:at, 892], [:text, "go_01"],
          [:at, 893], [:record, "早退", "篮球场", "何静"],
          [:at, 893], [:text, "go_02"],
          [:at, 894], [:text, "go_03"],
          [:at, 898], [:text, "go_04"],
          [:at, 898], [:record, "未签到", "艺体馆", "文学社"],
          [:at, 898], [:text, "go_05"],
          [:at, 898], [:text, "go_06"],
          [:at, 899], [:text, "go_07"],
          [:at, 900], [:text, "go_08"],
          [:at, 901], [:text, "go_09"],
          [:at, 904], [:score, "17:21", "终场"], [:text, "go_10"],
          [:at, 910], [:text, "go_11"],
          [:at, 930], [:ending, "go"]
        ]
      when :both
        [
          [:at, 892], [:text, "both_01"],
          [:at, 893], [:record, "早退", "篮球场", "何静"],
          [:at, 893], [:text, "both_02"],
          [:at, 894], [:text, "both_03"],
          [:at, 898], [:text, "both_04"],
          [:at, 898], [:record, "未签到", "艺体馆", "文学社"],
          [:at, 899], [:text, "both_05"],
          [:at, 900], [:text, "both_06"],
          [:at, 902], [:text, "both_07"],
          [:at, 904], [:score, "17:21", "终场"], [:text, "both_08"],
          [:at, 905], [:record, "返场", "篮球场", "体育委员"],
          [:at, 905], [:text, "both_09"],
          [:at, 910], [:text, "both_10"],
          [:at, 930], [:ending, "both"]
        ]
      else
        []
      end
    end

    def update_cutin
      @cutin_frames += 1
      return if @cutin_frames < 90
      @cutin.dispose if @cutin
      @cutin = nil
      cont = @cutin_continuation
      @cutin_continuation = nil
      @state = :route
      cont.resume if cont
    end
  end

  class Scene_KJEnding < Scene_Base
    @@pending = []

    def self.pending=(lines)
      @@pending = lines
    end

    def self.pending
      @@pending
    end

    def start
      $game_system = Game_System.new if $game_system.nil?
      super
      @window = Window_KJEnding.new(@@pending)
      @window.z = 100
    end

    def update
      super
      if Input.trigger?(:C)
        SceneManager.call(Scene_Title)
      end
    end

    def terminate
      @window.dispose if @window
      super
    end
  end
end
