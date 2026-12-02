export const GEN2_RAIL_BOUNDARY={
  "sourceManualID": 2454,
  "guideID": 1117455,
  "baseline": "Source-bound198Gen2 programme subset, not whole Plus flow alias",
  "entries": [
    {
      "stepID": 1125874,
      "programOfficialId": 990508,
      "guideID": 1117455,
      "role": "prepare",
      "lineIDs": [
        1125884,
        1125892,
        1125900,
        1125908,
        1125916,
        1125924
      ],
      "actorLineIDs": [],
      "restoreFields": {
        "seed": [
          380
        ],
        "focus": [],
        "note": "部品と工具を公式写真で確認してください。"
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly"
      ],
      "pending": [
        {
          "lineIDs": [
            1125916
          ],
          "action": "Gen2の脱落防止ピンは未登録です。一次写真を確認し、指示が出るまで外さないでください。"
        }
      ]
    },
    {
      "stepID": 1125932,
      "programOfficialId": 990566,
      "guideID": 1117455,
      "role": "place",
      "lineIDs": [
        1125978,
        1125970,
        1125946,
        1125962,
        1125954
      ],
      "actorLineIDs": [
        1125946
      ],
      "restoreFields": {
        "seed": [],
        "focus": [],
        "note": "",
        "actors": [
          {
            "refs": [
              382
            ],
            "label": "リニアレール",
            "axis": [
              0,
              -1,
              0
            ]
          }
        ]
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly",
        "pose",
        "focusPadding",
        "settledFocus"
      ],
      "pending": [
        {
          "lineIDs": [
            1125962,
            1125954,
            1125978
          ],
          "action": "キャリッジの中央移動、M3x6の2本の仮止め、脱落防止ピンの表示と保持動作は未実装です。"
        }
      ]
    },
    {
      "stepID": 1125986,
      "programOfficialId": 990620,
      "guideID": 1117455,
      "role": "retain",
      "lineIDs": [
        1126006,
        1125998,
        1126038,
        1126014,
        1126022,
        1126030
      ],
      "actorLineIDs": [],
      "restoreFields": {
        "focus": [],
        "note": "この手順は公式写真と説明を確認して進めてください。",
        "actors": []
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly",
        "pose",
        "focusPadding"
      ],
      "pending": [
        {
          "lineIDs": [
            1125998,
            1126038,
            1126014,
            1126022,
            1126030,
            1126006
          ],
          "action": "同じ安全ピンの移動と保持、残る4本のM3x6の仮止めは未実装です。この手順ではキャリッジを動かさないでください。"
        }
      ]
    },
    {
      "stepID": 1126046,
      "programOfficialId": 990680,
      "guideID": 1117455,
      "role": "installPrep",
      "lineIDs": [
        1126058,
        1126066,
        1126090,
        1126074,
        1126082
      ],
      "actorLineIDs": [],
      "restoreFields": {
        "focus": [],
        "note": "部品と工具を公式写真で確認してください。"
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly"
      ],
      "pending": [
        {
          "lineIDs": [
            1126066,
            1126090,
            1126082
          ],
          "action": "Gen2の固定用6本のM3x8rTと安全ピンの専用登録は未実装です。M3x8への置換はしません。"
        }
      ]
    },
    {
      "stepID": 1126098,
      "programOfficialId": 990732,
      "guideID": 1117455,
      "role": "install",
      "lineIDs": [
        1126136,
        1126112,
        1126120,
        1126128
      ],
      "actorLineIDs": [
        1126120
      ],
      "restoreFields": {
        "focus": [],
        "note": "",
        "actors": [
          {
            "scope": "rail",
            "label": "リニアレールアセンブリ",
            "axis": [
              0,
              -1,
              0
            ]
          }
        ]
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly"
      ],
      "pending": [
        {
          "lineIDs": [
            1126136,
            1126112,
            1126128
          ],
          "action": "左右のホルダー中央合わせ、向きの変更、左右各3本のM3x8rTによる裏側からの固定は未実装です。表示動作は同じレール一式の配置のみです。"
        }
      ]
    },
    {
      "stepID": 1126144,
      "programOfficialId": 990778,
      "guideID": 1117455,
      "role": "remove",
      "lineIDs": [
        1126154,
        1126162
      ],
      "actorLineIDs": [],
      "restoreFields": {
        "focus": [],
        "note": "この手順は公式写真と説明を確認して進めてください。",
        "actors": []
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly",
        "camera"
      ],
      "pending": [
        {
          "lineIDs": [
            1126154,
            1126162
          ],
          "action": "Gen2の2個の脱落防止ピンの取外しは未実装です。外したピンは以後使用しません。"
        }
      ]
    },
    {
      "stepID": 1128018,
      "programOfficialId": 992636,
      "guideID": 1117455,
      "role": "align",
      "lineIDs": [
        1128028,
        1128036,
        1128044
      ],
      "actorLineIDs": [],
      "restoreFields": {
        "focus": [],
        "note": "この手順は公式写真と説明を確認して進めてください。",
        "actors": []
      },
      "deleteFields": [
        "workpiecePoses",
        "linearRailAssembly",
        "pose",
        "camera",
        "settledFocus",
        "focusPadding"
      ],
      "pending": [
        {
          "lineIDs": [
            1128028,
            1128036,
            1128044
          ],
          "action": "キャリッジ中央確認と、レールを押し下げながら一次写真の順に6本のM3x6を本締めする動作は未実装です。"
        }
      ]
    }
  ]
};
