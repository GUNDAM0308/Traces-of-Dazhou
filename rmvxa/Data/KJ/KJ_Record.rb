# encoding: utf-8
# KJ_Record.rb - 情况记录
module KJ
  class Record
    attr_reader :entries

    def initialize
      @entries = []
    end

    def add(kind, time, place, who)
      entry = { "kind" => kind, "time" => time, "place" => place, "who" => who }
      @entries << entry
      entry
    end

    def negative
      @entries.select { |e| e["kind"] != "到场" }
    end

    def count_negative
      negative.size
    end

    def lines
      @entries.map do |e|
        sprintf("%s  %s  %s  %s", e["time"], e["place"], e["kind"], e["who"])
      end
    end
  end
end
